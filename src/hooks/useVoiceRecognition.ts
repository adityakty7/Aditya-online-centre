import { useCallback, useEffect, useRef, useState } from 'react';

import type { Model } from 'vosk-browser';
import { canDecode, listenOffline, preparePack } from './offlineSpeech';

type Recognition = {
  processLocally: boolean;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
};
type LocalOptions = { langs: string[]; processLocally: true };
type Engine = {
  new (): Recognition;
  available?(options: LocalOptions): Promise<string>;
  install?(options: LocalOptions): Promise<boolean>;
};
type State =
  | 'checking'
  | 'pack'
  | 'packFailed'
  | 'preparing'
  | 'requesting'
  | 'finishing'
  | 'unsupported'
  | 'download'
  | 'installing'
  | 'idle'
  | 'listening'
  | 'denied'
  | 'silent'
  | 'failed';

function engine() {
  const browser = window as Window & { SpeechRecognition?: Engine; webkitSpeechRecognition?: Engine };
  return [browser.SpeechRecognition, browser.webkitSpeechRecognition].find(
    (C) => C?.available && 'processLocally' in new C(),
  );
}

// Audio analysis is ephemeral. Recognition also works if the browser cannot share the mic.
function meter(bars: HTMLDivElement | null) {
  if (!bars || !navigator.mediaDevices?.getUserMedia || !window.AudioContext) return () => {};
  const context = new AudioContext();
  let capture: MediaStream | undefined,
    frame = 0,
    closed = false;
  function release() {
    closed = true;
    cancelAnimationFrame(frame);
    capture?.getTracks().forEach((track) => track.stop());
    if (context.state !== 'closed') void context.close().catch(() => {});
  }
  navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((stream) => {
      capture = stream;
      if (closed) return release();
      const analyzer = context.createAnalyser();
      analyzer.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyzer);
      const data = new Uint8Array(analyzer.frequencyBinCount);
      function draw() {
        analyzer.getByteFrequencyData(data);
        [2, 4, 7, 12, 20].forEach((bin, i) => {
          (bars!.children[i] as HTMLElement).style.transform = 'scaleY(' + (0.14 + data[bin] / 300) + ')';
        });
        frame = requestAnimationFrame(draw);
      }
      draw();
    })
    .catch(release);
  return release;
}

export function useVoiceRecognition(
  lang: 'hi-IN' | 'en-IN',
  onText: (value: string, final: boolean) => void,
) {
  const [state, setState] = useState<State>('checking');
  const bars = useRef<HTMLDivElement>(null);
  const current = useRef<Pick<Recognition, 'stop' | 'abort'> | null>(null);
  const pack = useRef<Model | null>(null);
  const download = useRef<AbortController | null>(null);
  const fallback = () => setState(canDecode() ? 'pack' : 'unsupported');
  const dispose = useRef(() => {});
  const cancel = useCallback(() => {
    download.current?.abort();
    download.current = null;
    const last = current.current;
    current.current = null;
    dispose.current();
    dispose.current = () => {};
    last?.abort();
  }, []);
  const version = useRef(0);
  useEffect(() => {
    const check = ++version.current;
    setState('checking');
    (async () => {
      const C = engine();
      if (!C) return fallback();
      const status = await C.available!({ langs: [lang], processLocally: true });
      if (check !== version.current) return;
      if (status === 'available') setState('idle');
      else if (status === 'downloadable' && C.install) setState('download');
      else fallback();
    })().catch(() => {
      if (check === version.current) fallback();
    });
    return () => {
      version.current++;
      cancel();
      pack.current?.terminate();
      pack.current = null;
    };
  }, [lang, cancel]);

  async function toggle() {
    if (current.current) return current.current.stop();
    const check = version.current;
    try {
      if (state === 'pack' || state === 'packFailed') {
        const controller = new AbortController();
        download.current = controller;
        setState('preparing');
        try {
          const model = await preparePack(lang, controller.signal);
          if (check !== version.current || controller.signal.aborted) return model.terminate();
          pack.current = model;
          setState('idle');
        } catch {
          if (!controller.signal.aborted) setState('packFailed');
        } finally {
          if (download.current === controller) download.current = null;
        }
        return;
      }
      if (pack.current) {
        setState('requesting');
        const session = listenOffline(pack.current, bars.current, setState, onText, (error) => {
          if (current.current !== session) return;
          current.current = null;
          setState(error ?? 'idle');
        });
        current.current = session;
        return;
      }
      const C = engine();
      if (!C) return fallback();
      if (state === 'download') {
        setState('installing');
        const options = { langs: [lang], processLocally: true } as const satisfies LocalOptions;
        const installed = (await C.install?.(options)) && (await C.available!(options)) === 'available';
        if (check === version.current) {
          if (installed) setState('idle');
          else fallback();
        }
        return;
      }
      if (!['idle', 'silent', 'denied', 'failed'].includes(state)) return;
      const recognition = new C();
      recognition.processLocally = true;
      if (recognition.processLocally !== true) return fallback();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = false;
      current.current = recognition;
      function finish(next: State) {
        if (current.current !== recognition) return;
        current.current = null;
        dispose.current();
        dispose.current = () => {};
        setState(next);
      }
      recognition.onresult = ({ results }) => {
        if (current.current !== recognition) return;
        const parts = Array.from(results);
        const text = parts
          .map((part) => part[0].transcript)
          .join(' ')
          .trim();
        const final = parts.every((part) => part.isFinal);
        if (text) onText(text, final);
        if (final) finish(text ? 'idle' : 'silent');
      };
      recognition.onerror = ({ error }) =>
        finish(
          error === 'language-not-supported' && canDecode()
            ? 'pack'
            : error === 'no-speech'
              ? 'silent'
              : ['not-allowed', 'service-not-allowed'].includes(error)
                ? 'denied'
                : 'failed',
        );
      recognition.onend = () => finish('silent');
      setState('listening');
      recognition.start();
      try {
        dispose.current = meter(bars.current);
      } catch {
        /* Optional visual meter */
      }
    } catch {
      if (version.current === check) {
        cancel();
        if (state === 'download') fallback();
        else setState('failed');
      }
    }
  }
  return {
    state,
    toggle,
    bars,
    cancel: () => {
      cancel();
      if (state === 'listening' || state === 'requesting' || state === 'finishing') setState('idle');
      if (state === 'preparing') fallback();
    },
  };
}

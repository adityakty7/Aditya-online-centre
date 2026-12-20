import type { Model, KaldiRecognizer } from 'vosk-browser';

export type SpeechLanguage = 'hi-IN' | 'en-IN';
export type VoiceError = 'denied' | 'silent' | 'failed';
export const packs = { 'hi-IN': '/speech/hi-0.22.tar.gz', 'en-IN': '/speech/en-in-0.4.tar.gz' };

export function canDecode() {
  return !!(
    window.isSecureContext &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    window.WebAssembly &&
    window.Worker &&
    window.AudioContext &&
    window.AudioWorkletNode
  );
}

// vosk-browser stores the extracted language pack in IndexedDB. No audio goes into that cache.
export async function preparePack(language: SpeechLanguage, signal: AbortSignal): Promise<Model> {
  const { Model } = await import('vosk-browser');
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const model = new Model(packs[language], -2);
    // In 0.0.8 Model.terminate() needs an initialized model. Stop the worker directly
    // when a download is cancelled before the model exists.
    const worker = (model as unknown as { worker: Worker }).worker;
    const timeout = window.setTimeout(fail, 180000);
    function clear() {
      clearTimeout(timeout);
      signal.removeEventListener('abort', fail);
      worker.removeEventListener('error', fail);
    }
    function fail() {
      clear();
      worker.terminate();
      reject(new Error('Offline pack unavailable'));
    }
    worker.addEventListener('error', fail);
    signal.addEventListener('abort', fail, { once: true });
    model.on('error', fail);
    model.on('load', (event) => {
      if (event.event !== 'load' || !event.result) return fail();
      clear();
      resolve(model);
    });
  });
}

export function listenOffline(
  model: Model,
  bars: HTMLDivElement | null,
  onState: (state: 'listening' | 'finishing') => void,
  update: (text: string, final: boolean) => void,
  finish: (error?: VoiceError) => void,
) {
  const context = new AudioContext({ sampleRate: 16000 });
  let stream: MediaStream | undefined,
    node: AudioWorkletNode | undefined,
    decoder: KaldiRecognizer | undefined;
  let closed = false,
    flushing = false,
    partial = '',
    spoken = '',
    pending = 0,
    heard = false,
    quiet = 0,
    timeout = 0;
  function releaseMic() {
    clearTimeout(timeout);
    if (node) {
      node.port.onmessage = null;
      node.disconnect();
    }
    stream?.getTracks().forEach((track) => track.stop());
    if (context.state !== 'closed') void context.close().catch(() => {});
    if (bars) for (const bar of bars.children) (bar as HTMLElement).style.removeProperty('transform');
  }
  function abort() {
    if (closed) return;
    closed = true;
    releaseMic();
    decoder?.remove();
  }
  function done(text: string) {
    if (closed) return;
    abort();
    if (text) update(text, true);
    finish(text ? undefined : 'silent');
  }
  function fail(error: VoiceError) {
    if (closed) return;
    abort();
    finish(error);
  }
  function stop() {
    if (closed || flushing) return;
    if (!decoder) return fail('silent');
    flushing = true;
    releaseMic();
    onState('finishing');
    decoder.retrieveFinalResult();
    // Slower handsets may still be decoding audio after the mic has stopped.
    timeout = window.setTimeout(() => fail('failed'), 45000);
  }
  async function start() {
    const resume = context.resume();
    const worklet = context.audioWorklet.addModule('/speech/mic.js');
    const permission = navigator.mediaDevices
      .getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      .then((s) => {
        if (closed) s.getTracks().forEach((track) => track.stop());
        else stream = s;
      });
    await Promise.all([resume, worklet, permission]);
    if (closed || !stream) return;
    decoder = new model.KaldiRecognizer(context.sampleRate);
    decoder.on('partialresult', (event) => {
      if (closed || event.event !== 'partialresult') return;
      pending--;
      const value = (spoken + ' ' + event.result.partial).trim();
      if (value && value !== partial) {
        partial = value;
        update(value, false);
      }
    });
    decoder.on('result', (event) => {
      if (closed || event.event !== 'result') return;
      // Each queued PCM block emits one partial or result. A result after
      // those blocks is the reply to retrieveFinalResult, even if it is empty.
      const final = flushing && pending === 0;
      if (!final) pending--;
      const value = event.result.text.trim();
      if (value) spoken = (spoken + ' ' + value).trim();
      if (final) return done(spoken || partial);
      if (value) {
        partial = spoken;
        update(spoken, false);
      }
    });
    decoder.on('error', () => fail('failed'));
    node = new AudioWorkletNode(context, 'order-microphone');
    node.onprocessorerror = () => fail('failed');
    node.port.onmessage = ({ data }: { data: Float32Array }) => {
      if (closed || flushing) return;
      pending++;
      decoder?.acceptWaveformFloat(data, context.sampleRate);
      let energy = 0;
      for (const sample of data) energy += sample * sample;
      if (Math.sqrt(energy / data.length) > 0.009) {
        heard = true;
        quiet = 0;
      } else if (heard) {
        quiet += data.length / context.sampleRate;
        if (quiet >= 2) return stop();
      }
      if (bars) {
        for (let i = 0; i < bars.childElementCount; i++) {
          let volume = 0;
          for (let j = i; j < data.length; j += 5) volume += data[j] ** 2;
          (bars.children[i] as HTMLElement).style.transform =
            'scaleY(' + Math.min(1, 0.13 + Math.sqrt(volume / data.length) * 28) + ')';
        }
      }
    };
    context.createMediaStreamSource(stream).connect(node).connect(context.destination);
    stream.getAudioTracks()[0].onended = stop;
    onState('listening');
    timeout = window.setTimeout(stop, 30000);
  }
  start().catch((e) => fail(['NotAllowedError', 'SecurityError'].includes(e?.name) ? 'denied' : 'failed'));
  return { stop, abort };
}

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Images, Paperclip, X } from "lucide-react";
import type { StructuredDocRequirement as Doc } from "../utils/rules";
import {
  full,
  prepare,
  readPage,
  scanRules,
  valid,
  type Page,
  type Point,
} from "../utils/scan";
import "./scanner.css";

function Preview({ blob, alt }: { blob: Blob; alt: string }) {
  const [src, set] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    set(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return src ? <img src={src} alt={alt} /> : null;
}

type Props = {
  doc: Doc | null;
  en: boolean;
  title: string;
  accept: string;
  disabled: boolean;
  replace: boolean;
  feedback: React.AriaAttributes;
  attach: (file: File, prepared: boolean) => Promise<boolean>;
  active: (open: boolean) => void;
  limit: boolean;
};
export function Scanner({
  doc,
  en,
  title,
  accept,
  disabled,
  replace,
  feedback,
  attach,
  active,
  limit,
}: Props) {
  const rule = scanRules(doc),
    id = "attach-" + (doc?.docId || "extra");
  const [pages, setPages] = useState<Page[]>([]),
    [index, select] = useState(0);
  const [result, setResult] = useState<Awaited<ReturnType<typeof prepare>>>();
  const [busy, status] = useState(""),
    [error, fail] = useState(""),
    [notice, say] = useState("");
  const [crop, adjust] = useState(false),
    [zoom, magnify] = useState(false),
    [pdf, makePDF] = useState(!rule.image);
  const [open, show] = useState(false);
  const token = useRef(0),
    locked = useRef(false),
    dest = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const camera = useRef<HTMLInputElement>(null),
    gallery = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null);
  const page = pages[index];
  const t = (a: string, b: string) => (en ? a : b);
  const multiple = rule.policy.kind === "document" && rule.pdf;
  const name = (i: number) =>
    rule.sides && i < 2
      ? i
        ? t("Back", "पीछे")
        : t("Front", "सामने")
      : t("Page ", "पन्ना ") + (i + 1);
  const message = t("File attached on this device", "फ़ाइल जोड़ दी गई");
  function close() {
    token.current++;
    locked.current = false;
    status("");
    fail("");
    show(false);
    setPages([]);
    setResult(undefined);
    adjust(false);
    magnify(false);
    select(0);
    makePDF(!rule.image);
  }
  useEffect(
    () => () => {
      token.current++;
      locked.current = false;
    },
    [],
  );
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    if (typeof el.showModal !== "function") {
      close();
      fail(
        t(
          "Update your browser or choose a PDF or file.",
          "ब्राउज़र अपडेट करें या PDF या फ़ाइल चुनें।",
        ),
      );
      active(false);
      return;
    }
    el.showModal();
    const back = () => close();
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("popstate", back);
      el.close();
      active(false);
      document.getElementById(id)?.focus({ preventScroll: true });
    };
  }, [open]);
  async function run(fn: (current: () => boolean) => Promise<void>) {
    if (locked.current || disabled) return;
    const epoch = ++token.current,
      current = () => epoch === token.current;
    locked.current = true;
    status(t("Preparing…", "तैयार हो रहा है…"));
    fail("");
    say("");
    try {
      await fn(current);
    } catch (err) {
      if (!current()) return;
      const reason = err instanceof Error ? err.message : "";
      fail(
        reason === "size"
          ? t(
              "Photo too large. Check the input limit.",
              "फ़ोटो बड़ी है। साइज़ सीमा जाँचें।",
            )
          : reason === "duplicate"
            ? t(
                "Already added. Choose a different page.",
                "यह पन्ना जुड़ चुका है। दूसरा चुनें।",
              )
            : reason === "quality"
              ? t(
                  "Cannot fit clearly. Retake closer in even light or use a smaller original.",
                  "साफ़ कॉपी नहीं बन सकी। अच्छी रोशनी में पास से फिर लें या छोटी फ़ाइल चुनें।",
                )
              : t(
                  "Cannot read this image. Try JPG or PNG.",
                  "फ़ोटो नहीं खुली। JPG या PNG चुनें।",
                ),
      );
    } finally {
      if (current()) {
        locked.current = false;
        status("");
      }
    }
  }
  function pick(which: typeof camera, i: number) {
    if (limit) {
      fail(t("Remove a file before adding another.", "पहले एक फ़ाइल हटाएँ।"));
      return;
    }
    dest.current = i;
    fail("");
    say("");
    if (which === camera)
      say(
        t(
          "No camera? Open in Chrome or Safari, or choose Gallery.",
          "कैमरा नहीं खुला? Chrome या Safari में खोलें या गैलरी चुनें।",
        ),
      );
    try {
      which.current?.click();
    } catch {
      fail(
        t(
          "Open this page in Chrome or Safari or choose a file.",
          "Chrome या Safari में खोलें या फ़ाइल चुनें।",
        ),
      );
    }
  }
  function change(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || locked.current || disabled) return;
    if (!rule.enabled && f.type.startsWith("image/")) {
      fail(
        t(
          "Choose the original file in the listed format.",
          "बताए गए फ़ॉर्मेट की मूल फ़ाइल चुनें।",
        ),
      );
      return;
    }
    const at = dest.current;
    if (at > pages.length) return;
    if (
      !open &&
      (!rule.enabled || !f.type.startsWith("image/")) &&
      e.target === file.current
    ) {
      void run(async (current) => {
        if ((await attach(f, false)) && current()) say(message);
      });
      return;
    }
    if (!open) {
      show(true);
      active(true);
    }
    void run(async (current) => {
      const next = await readPage(f, doc);
      if (!current()) return;
      for (const [i, p] of pages.entries()) {
        if (!current()) return;
        if (i === at || p.file.size !== f.size) continue;
        const a = new Uint8Array(await p.file.arrayBuffer()),
          b = new Uint8Array(await f.arrayBuffer());
        if (a.every((v, k) => v === b[k])) throw Error("duplicate");
      }
      if (!current()) return;
      const list = pages.slice();
      list[at] = next;
      setPages(list);
      select(at);
      adjust(false);
      magnify(false);
      if (list.length > 1) makePDF(true);
    });
  }
  function sources(i: number, again = false) {
    return (
      <div className="sc-row">
        <input
          hidden
          ref={camera}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={change}
        />
        <input
          hidden
          ref={gallery}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={change}
        />
        <button
          type="button"
          className="sc-hot"
          disabled={disabled || !!busy}
          onClick={() => pick(camera, i)}
        >
          <Camera size={18} />
          {again
            ? t("Retake", "दोबारा लें")
            : !rule.image
              ? t("Scan to PDF", "PDF स्कैन")
              : t("Take photo", "फ़ोटो खींचें")}
        </button>
        <button
          type="button"
          disabled={disabled || !!busy}
          onClick={() => pick(gallery, i)}
        >
          <Images size={17} />
          {t("Gallery", "गैलरी")}
        </button>
      </div>
    );
  }
  function edit(fields: Partial<Page>) {
    const list = pages.slice();
    list[index] = { ...page, ...fields };
    setPages(list);
  }
  function move(i: number, x: number, y: number) {
    const q = page.corners.slice();
    q[i] = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))];
    if (valid(q)) edit({ corners: q });
  }
  function reorder(dir: number) {
    const a = pages.slice(),
      next = index + dir;
    [a[index], a[next]] = [a[next], a[index]];
    setPages(a);
    select(next);
  }
  const alerts = (
    <>
      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </>
  );
  const warning = pages.some((p) => p.warning);
  const helper = t(
    "Keep all four corners and text clear.",
    "चारों कोने और लिखाई साफ़ रखें।",
  );
  return (
    <div className="sc-pick" role="group" aria-label={title}>
      {!open && rule.enabled && sources(0)}
      <input hidden ref={file} type="file" accept={accept} onChange={change} />
      <button
        type="button"
        id={id}
        {...feedback}
        aria-label={t("Choose file for ", "फ़ाइल चुनें — ") + title}
        disabled={disabled || !!busy || open}
        onClick={() => pick(file, 0)}
      >
        <Paperclip size={16} />
        {replace ? t("Replace file", "फ़ाइल बदलें") : t("Choose file", "फ़ाइल चुनें")}
      </button>
      {rule.enabled && (
        <small>
          {rule.policy.kind === "document"
            ? helper
            : t("Keep the full subject visible.", "पूरी तस्वीर दिखाएँ।")}{" "}
          {t("Input", "फ़ोटो")} ≤ {rule.policy.maxInput / 1e6} MB ·{" "}
          {t("Final", "अंतिम")} ≤ {rule.policy.cap / 1000} KB
        </small>
      )}
      {!open && alerts}
      {open &&
        createPortal(
          <dialog
            className="sc-dialog"
            ref={dialog}
            aria-label={title}
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
          >
            <div className="sc-head">
              <b>{title}</b>
              <button
                type="button"
                aria-label={t("Cancel", "रद्द करें")}
                onClick={close}
              >
                <X />
              </button>
            </div>
            <div className="sc-body">
              {alerts}
              {!result && (
                <>
                  {page && (
                    <>
                      <div className="sc-pages">
                        {pages.map((p, i) => (
                          <button
                            key={i}
                            disabled={!!busy}
                            aria-pressed={i === index}
                            onClick={() => {
                              select(i);
                              adjust(false);
                              magnify(false);
                            }}
                          >
                            <img
                              alt=""
                              src={p.thumb}
                              style={{
                                transform: "rotate(" + p.turn * 90 + "deg)",
                              }}
                            />
                            {name(i)}
                            {p.warning ? " ⚠" : ""}
                          </button>
                        ))}
                      </div>
                      <div className="sc-window">
                        <div
                          className="sc-img"
                          style={{ width: zoom ? "190%" : "100%" }}
                        >
                          {crop ? (
                            <div className="sc-crop">
                              <img
                                src={page.thumb}
                                draggable={false}
                                alt={title}
                              />
                              <svg
                                viewBox="0 0 1 1"
                                preserveAspectRatio="none"
                                aria-hidden
                              >
                                <polygon
                                  points={page.corners.join(" ")}
                                  fill="#ffaf4026"
                                  stroke="#ff7b20"
                                  strokeWidth="3"
                                  vectorEffect="non-scaling-stroke"
                                />
                              </svg>
                              {page.corners.map(([x, y], i) => (
                                <button
                                  key={i}
                                  aria-label={
                                    t("Corner ", "कोना ") +
                                    (i + 1) +
                                    " " +
                                    Math.round(x * 100) +
                                    "%, " +
                                    Math.round(y * 100) +
                                    "%"
                                  }
                                  style={{
                                    left: x * 100 + "%",
                                    top: y * 100 + "%",
                                  }}
                                  onPointerDown={(e) =>
                                    e.currentTarget.setPointerCapture(
                                      e.pointerId,
                                    )
                                  }
                                  onPointerMove={(e) => {
                                    if (
                                      e.currentTarget.hasPointerCapture(
                                        e.pointerId,
                                      )
                                    ) {
                                      const box =
                                        e.currentTarget.parentElement!.getBoundingClientRect();
                                      move(
                                        i,
                                        (e.clientX - box.left) / box.width,
                                        (e.clientY - box.top) / box.height,
                                      );
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    const k = e.key;
                                    if (!k.startsWith("Arrow")) return;
                                    e.preventDefault();
                                    move(
                                      i,
                                      x +
                                        (k === "ArrowRight"
                                          ? 0.01
                                          : k === "ArrowLeft"
                                            ? -0.01
                                            : 0),
                                      y +
                                        (k === "ArrowDown"
                                          ? 0.01
                                          : k === "ArrowUp"
                                            ? -0.01
                                            : 0),
                                    );
                                  }}
                                >
                                  {i + 1}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div
                              className="sc-original"
                              style={{
                                aspectRatio: page.turn % 2 ? "1" : "auto",
                              }}
                            >
                              <img
                                src={page.thumb}
                                alt={name(index)}
                                style={{
                                  transform:
                                    "rotate(" + 90 * page.turn + "deg)",
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                      {page.warning && (
                        <p role="alert">
                          {page.warning === "dark"
                            ? t(
                                "Too dark. Try brighter light.",
                                "रोशनी कम है। उजाले में फिर लें।",
                              )
                            : t(
                                "Possibly blurry. Hold steady and retake.",
                                "फ़ोटो धुंधली लग रही है। फ़ोन स्थिर रखकर फिर लें।",
                              )}
                        </p>
                      )}
                      <fieldset disabled={!!busy}>
                        <div className="sc-row">
                          <button onClick={() => magnify(!zoom)}>
                            {zoom ? "−" : "+ "} {t("Zoom", "ज़ूम")}
                          </button>
                          {!crop && (
                            <button
                              onClick={() =>
                                edit({ turn: (page.turn + 1) % 4 })
                              }
                            >
                              {t("Rotate", "घुमाएँ")}
                            </button>
                          )}
                          <button
                            onClick={() => {
                              adjust(!crop);
                              magnify(false);
                            }}
                          >
                            {crop
                              ? t("Done", "हो गया")
                              : t("Adjust crop", "किनारे ठीक करें")}
                          </button>
                          <button
                            onClick={() => edit({ turn: 0, corners: full() })}
                          >
                            {t("Restore original", "मूल फ़ोटो")}
                          </button>
                        </div>
                        {crop && (
                          <p>
                            {t(
                              "Drag corners on the original. Check the corrected page in Preview.",
                              "मूल फ़ोटो के कोने खिसकाएँ। प्रीव्यू में सीधा पन्ना देखें।",
                            )}
                          </p>
                        )}
                        {crop && page.suggest && (
                          <button
                            onClick={() => edit({ corners: page.suggest })}
                          >
                            {t("Suggest edges", "किनारे सुझाएँ")}
                          </button>
                        )}
                        {sources(index, true)}
                        {pages.length > 1 && (
                          <div className="sc-row">
                            <button
                              disabled={!index}
                              onClick={() => reorder(-1)}
                            >
                              {t("Earlier", "पहले")}
                            </button>
                            <button
                              disabled={index === pages.length - 1}
                              onClick={() => reorder(1)}
                            >
                              {t("Later", "बाद में")}
                            </button>
                            <button
                              onClick={() => {
                                setPages(pages.filter((_, i) => index !== i));
                                select(0);
                                adjust(false);
                              }}
                            >
                              {t("Remove", "हटाएँ")}
                            </button>
                          </div>
                        )}
                        {multiple && pages.length < 8 && (
                          <div className="sc-row">
                            <button onClick={() => pick(camera, pages.length)}>
                              {rule.sides && pages.length === 1
                                ? t("+ Back", "+ पीछे की फ़ोटो")
                                : t("+ Scan page", "+ पन्ना लें")}
                            </button>
                            <button onClick={() => pick(gallery, pages.length)}>
                              {t("+ Gallery page", "+ गैलरी से पन्ना")}
                            </button>
                          </div>
                        )}
                        {rule.pdf && rule.image && (
                          <label>
                            <input
                              type="checkbox"
                              disabled={pages.length > 1}
                              checked={pdf}
                              onChange={(e) => makePDF(e.target.checked)}
                            />{" "}
                            {t("Save as one PDF", "एक PDF बनाएँ")}
                          </label>
                        )}
                        {rule.sides && pages.length === 1 && (
                          <p>
                            {t(
                              "Include both sides. If already together, check both in Preview.",
                              "दोनों तरफ दिखाएँ। एक ही फ़ोटो में हैं तो प्रीव्यू में दोनों जाँचें।",
                            )}
                          </p>
                        )}
                        {!rule.pdf && (
                          <p>
                            {doc?.allowMultiple
                              ? t(
                                  "Attach each page separately.",
                                  "हर पन्ना अलग जोड़ें।",
                                )
                              : t(
                                  "One image only. Include all required details in one photo.",
                                  "एक ही फ़ोटो में सभी ज़रूरी हिस्से दिखाएँ।",
                                )}
                          </p>
                        )}
                        {pdf && (
                          <p>
                            {t(
                              "Scanned PDF only. Upload the original for a digital signature.",
                              "यह स्कैन है। डिजिटल हस्ताक्षर के लिए मूल PDF चुनें।",
                            )}
                          </p>
                        )}
                      </fieldset>
                    </>
                  )}
                  {!page && !busy && sources(0)}
                </>
              )}
              {result && (
                <>
                  <p role="status">
                    {result.file.name} · {(result.file.size / 1000).toFixed(1)}{" "}
                    KB
                  </p>
                  <button onClick={() => magnify(!zoom)}>
                    {zoom ? "−" : "+"} {t("Zoom", "ज़ूम")}
                  </button>
                  {result.images.map((img, i) => (
                    <section key={i}>
                      <strong>
                        {name(i)} · {i + 1}/{pages.length}
                      </strong>
                      <div className="sc-window">
                        <div style={{ width: zoom ? "200%" : "100%" }}>
                          <Preview blob={img} alt={name(i)} />
                        </div>
                      </div>
                    </section>
                  ))}
                  {warning && (
                    <p role="alert">
                      {t(
                        "Check clarity before attaching.",
                        "जोड़ने से पहले लिखाई जाँचें।",
                      )}
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="sc-row sc-foot">
              <button
                onClick={() => {
                  if (result) {
                    setResult(undefined);
                    magnify(false);
                  } else close();
                }}
              >
                {result ? t("Edit", "बदलें") : t("Cancel", "रद्द करें")}
              </button>
              {page && (
                <button
                  disabled={!!busy}
                  className="sc-hot"
                  onClick={() =>
                    run(async (current) => {
                      if (result) {
                        if ((await attach(result.file, true)) && current()) {
                          close();
                          say(message);
                        } else if (current()) {
                          fail(
                            t(
                              "Not attached. Check the file limits or duplicates.",
                              "फ़ाइल नहीं जुड़ी। सीमा या डुप्लीकेट जाँचें।",
                            ),
                          );
                          setResult(undefined);
                        }
                        return;
                      }
                      const ready = await prepare(pages, doc, pdf, (n) => {
                        if (!current()) throw Error();
                        status(
                          t("Preparing ", "तैयारी ") + n + "/" + pages.length,
                        );
                      });
                      if (current()) {
                        magnify(false);
                        adjust(false);
                        setResult(ready);
                        dialog.current
                          ?.querySelector(".sc-body")
                          ?.scrollTo(0, 0);
                      }
                    })
                  }
                >
                  {result
                    ? warning
                      ? t("Use anyway", "फिर भी जोड़ें")
                      : t("Use this photo", "इसे जोड़ें")
                    : t("Preview", "प्रीव्यू देखें")}
                </button>
              )}
            </div>
          </dialog>,
          document.body,
        )}
    </div>
  );
}

"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, File, Microphone, Plus, Snowflake, X } from "meya-icons/react/outline";

export interface FrostingChatboxProps {
  placeholder?: string;
  models?: string[];
  onSubmit: (text: string, model: string, files: File[]) => void;
  /** Supply a transcript from your own voice UI. Omit this to hide the mic. */
  onVoice?: () => string | Promise<string>;
  /** Keep the ice still, for example in a paused preview. */
  paused?: boolean;
  className?: string;
}

// Paint each corner once at 2x. The mask grows over this texture without a
// render loop or a layout read. Angles are measured from the nearest edge.
function paintIce(canvas: HTMLCanvasElement, seed: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 160, 96);
  ctx.lineCap = "round";
  ctx.strokeStyle = ctx.fillStyle = "#d2eaff";

  function branch(c: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, depth: number) {
    const n = Math.ceil(length / (depth ? 3 : 5));
    const dx = (Math.cos(angle) * length) / n,
      dy = (Math.sin(angle) * length) / n;
    for (let i = 0; i < n; i++) {
      const taper = 1 - i / n;
      c.lineWidth = (depth === 0 ? 1.1 : depth === 1 ? 0.65 : 0.44) * (0.55 + 0.45 * taper);
      c.globalAlpha = (0.4 + random() * 0.5) * (0.6 + 0.4 * taper) * (1 - depth * 0.18);
      c.beginPath();
      c.moveTo(x, y);
      x += dx;
      y += dy;
      c.lineTo(x, y);
      c.stroke();
      if (depth === 2 || i === 0) continue;
      const size = length * taper * (0.12 + random() * 0.26);
      if (size < 2) continue;
      for (const side of [-1, 1]) {
        branch(c, x, y, angle + (side * Math.PI) / 3, size * (0.65 + random() * 0.4), depth + 1);
      }
    }
  }

  // Long spines interleaved with little six-sided crystals at the rim.
  for (const [x, y, degrees, length] of [
    [21, 0, 7, 118],
    [37, 0, 24, 65],
    [8, 4, 29, 102],
    [4, 6, 44, 73],
    [0, 10, 66, 65],
    [0, 21, 83, 55],
    [72, 0, 26, 39],
    [0, 36, 32, 36],
  ]) {
    branch(ctx, x, y, ((degrees + random() * 4) * Math.PI) / 180, length, 0);
  }
  for (let i = 0; i < 26; i++) {
    const x = random() * 121,
      y = random() * 13,
      angle = random();
    for (let j = 0; j < 6; j++) branch(ctx, x, y, angle + (j * Math.PI) / 3, 2 + random() * 9, 1);
  }
  for (let i = 0; i < 1300; i++) {
    const x = random() * 155,
      y = random() ** 2 * (86 - x * 0.45);
    ctx.globalAlpha = random() * 0.75;
    ctx.beginPath();
    ctx.arc(x, y, 0.15 + random() ** 4 * 0.82, 0, 2 * Math.PI);
    ctx.fill();
  }
  // Larger flakes glint where the ferns thin out.
  for (const [x, y, r] of [
    [51, 49, 7],
    [111, 26, 5],
    [30, 68, 3.5],
    [89, 12, 3],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(random());
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, r);
      ctx.moveTo(-r * 0.23, r * 0.78);
      ctx.lineTo(0, r * 0.54);
      ctx.lineTo(r * 0.23, r * 0.78);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Soft falloff keeps the edges organic even on narrow composers.
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 1;
  ctx.scale(1, 0.57);
  const fade = ctx.createRadialGradient(0, 0, 32, 0, 0, 158);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(0.63, "#ffffffc0");
  fade.addColorStop(1, "#fff0");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 160, 170);
  ctx.globalCompositeOperation = "source-over";
}

function Ice({
  lower,
  melted = false,
  paused = false,
  small = false,
}: {
  lower?: boolean;
  melted?: boolean;
  paused?: boolean;
  small?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    paintIce(ref.current!, lower ? 12 : 3);
  }, [lower]);
  return (
    <canvas
      aria-hidden
      ref={ref}
      width={320}
      height={192}
      className={`pointer-events-none absolute ${paused || small ? "" : "motion-safe:starting:[mask-size:94%_94%]!"} origin-center bg-[radial-gradient(ellipse_at_top_left,#d2eaff72,transparent_69%)] brightness-[0.6] saturate-[1.9] dark:brightness-100 dark:saturate-100 motion-reduce:transition-none! ${
        small
          ? "right-0 top-0 size-full -scale-x-100"
          : lower
            ? "bottom-0 left-0 h-[72px] w-[98px] -scale-y-100"
            : "right-0 top-0 h-[91px] w-[min(38%,160px)] -scale-x-100"
      }`}
      style={{
        maskImage: "radial-gradient(ellipse 100% 100% at top left, black 27%, transparent 64%)",
        maskRepeat: "no-repeat",
        maskSize: melted ? "32% 32%" : "222% 222%",
        opacity: melted ? 0.38 : 1,
        transition: paused
          ? "none"
          : melted
            ? "mask-size 280ms cubic-bezier(.23,1,.32,1), opacity 180ms ease"
            : "mask-size 3200ms 420ms cubic-bezier(.25,.65,.25,1), opacity 900ms 420ms ease",
      }}
    />
  );
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-select";
const icon = `grid size-9 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-subtle hover:text-fg motion-safe:transition-transform active:scale-95 ${ring}`;

export function FrostingChatbox({
  placeholder = "Ask Stacks anything…",
  models = ["Auto", "Fast", "Thinking"],
  onSubmit,
  onVoice,
  paused = false,
  className = "",
}: FrostingChatboxProps) {
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const flakes = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [selected, setSelected] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const model = models.includes(selected) ? selected : (models[0] ?? "Auto");
  const melted = !!text || !!files.length || listening;
  const ready = !listening && (!!text.trim() || files.length > 0);

  async function dictate() {
    if (!onVoice || listening) return;
    setListening(true);
    setError("");
    try {
      const words = (await onVoice()).trim();
      if (words) setText((draft) => [draft.trimEnd(), words].filter(Boolean).join(" "));
    } catch {
      setError("Couldn’t add dictation. Try again.");
    } finally {
      setListening(false);
      input.current?.focus();
    }
  }

  function send() {
    if (!ready) return;
    onSubmit(text.trim(), model, files);
    setFiles([]);
    setText("");
    setError("");
    input.current?.focus();
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    flakes.current?.querySelectorAll("i").forEach((flake, i) => {
      const side = i % 2 ? -1 : 1;
      const drift = side * (10 + ((i * 17) % 48));
      flake.animate?.(
        [
          { transform: "translate(0,0)", opacity: 0 },
          { transform: `translate(${drift * 0.35}px,-${5 + (i % 9)}px)`, opacity: 1, offset: 0.22 },
          { transform: `translate(${drift}px,${32 + (i % 5) * 8}px) rotate(140deg)`, opacity: 0 },
        ],
        { duration: 490 + ((i * 31) % 260), easing: "ease-out" },
      );
    });
  }

  return (
    <div
      className={`relative isolate w-full rounded-[24px] bg-surface p-3 text-fg shadow-[var(--shadow-card)] has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-select/50 ${className}`}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <Ice melted={melted} paused={paused} />
        <div
          className="absolute inset-0"
          style={{ maskImage: "radial-gradient(circle at 30px calc(100% - 30px), transparent 9px, black 30px)" }}
        >
          <Ice lower melted={melted} paused={paused} />
        </div>
      </div>
      {files.length > 0 && (
        <div className="relative mb-2 flex flex-wrap gap-1.5">
          {files.map((file, i) => (
            <button
              type="button"
              key={i}
              aria-label={`Remove ${file.name}`}
              className={`flex max-w-full items-center gap-1.5 rounded-xl bg-subtle px-2.5 py-2 text-[13px] ${ring}`}
              onClick={() => {
                setFiles(files.filter((_, index) => index !== i));
                input.current?.focus();
              }}
            >
              <File size={15} aria-hidden />
              <span className="truncate">{file.name}</span>
              <X size={14} aria-hidden />
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={input}
        aria-label="Message"
        rows={2}
        value={text}
        placeholder={placeholder}
        onChange={(event) => {
          setText(event.target.value);
          setError("");
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
          event.preventDefault();
          if (!event.repeat) send();
        }}
        className="relative block max-h-44 min-h-[74px] w-full resize-none rounded-xl bg-transparent px-1.5 py-1 text-[16px] leading-6 outline-none [field-sizing:content] placeholder:text-fg-subtle sm:text-[15px]"
      />
      <div className="relative mt-2.5 flex items-center gap-1.5">
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const added = Array.from(e.currentTarget.files ?? []);
            setFiles((prev) => [...prev, ...added]);
            e.currentTarget.value = "";
            input.current?.focus();
          }}
        />
        <button type="button" className={icon} aria-label="Attach files" onClick={() => picker.current?.click()}>
          <Plus size={22} aria-hidden />
        </button>
        {models.length > 0 && (
          <label className="relative flex h-8 min-w-0 items-center gap-2 rounded-full bg-subtle px-3 text-[13px] font-medium has-focus-visible:ring-2 has-focus-visible:ring-select">
            <Snowflake size={16} className="shrink-0" aria-hidden />
            <span className="truncate">{model}</span>
            <ChevronDown size={14} className="shrink-0 text-fg-muted" aria-hidden />
            <select
              aria-label="Model"
              value={model}
              onChange={(e) => setSelected(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {models.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        )}
        <span className="flex-1" />
        {onVoice && (
          <button
            className={icon}
            type="button"
            aria-label={listening ? "Listening" : "Dictate"}
            disabled={listening}
            onClick={dictate}
          >
            <Microphone size={21} className={listening ? "text-select motion-safe:animate-pulse" : ""} aria-hidden />
          </button>
        )}
        <button
          type="button"
          aria-label="Send"
          disabled={!ready}
          onClick={send}
          className={`grid size-9 shrink-0 place-items-center rounded-full bg-[var(--inverse)] text-[var(--inverse-fg)] disabled:opacity-35 motion-safe:transition-[opacity,transform] enabled:active:scale-95 ${ring}`}
        >
          <ArrowUp size={22} aria-hidden />
        </button>
      </div>
      <div
        ref={flakes}
        aria-hidden
        className="pointer-events-none absolute inset-0 text-[#78acd4] dark:text-[#d5eaff] motion-reduce:hidden"
      >
        {Array.from({ length: 18 }, (_, i) => (
          <i
            key={i}
            className="absolute rounded-[1px] bg-current opacity-0"
            style={{
              [i % 2 ? "right" : "left"]: 10 + ((i * 7) % 26),
              [i % 2 ? "top" : "bottom"]: 6 + ((i * 9) % 15),
              width: 1.5 + (i % 3),
              height: 1.5 + (i % 2),
            }}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

// The compact controls crop the same crystal texture to fit their edge.
// Only the decoration clips, so focus rings and popovers can extend outside.
function FrostEdge({ className, onEmpty = false }: { className: string; onEmpty?: boolean }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] motion-safe:transition-opacity ${onEmpty ? "opacity-0 peer-[:placeholder-shown:not(:focus)]:opacity-100" : ""}`}
    >
      <span
        className={`absolute end-0 top-0 motion-safe:transition-opacity motion-safe:duration-150 rtl:-scale-x-100 ${className}`}
      >
        <Ice small />
      </span>
    </span>
  );
}

export function FrostButton({
  children,
  type = "button",
  className = "",
  static: fixed = false,
  ...props
}: ComponentProps<"button"> & { static?: boolean }) {
  return (
    <button
      {...props}
      type={type}
      className={`group/frost-button relative inline-flex min-h-11 items-center justify-center rounded-full bg-[#233342] px-6 text-sm font-medium text-white shadow-[inset_0_1px_0_#ffffff24,0_1px_3px_#0002] enabled:hover:bg-[#2c4053] disabled:cursor-not-allowed disabled:opacity-45 motion-safe:transition-[background-color,scale] ${fixed ? "" : "motion-safe:enabled:active:scale-[.96]"} ${ring} ${className}`}
    >
      <FrostEdge className="h-9 w-[min(40%,62px)] brightness-[1.67] saturate-50 group-[:enabled:hover]/frost-button:opacity-30 group-focus-visible/frost-button:opacity-30 dark:brightness-100 dark:saturate-100" />
      <span className="relative inline-flex items-center justify-center gap-2">{children}</span>
    </button>
  );
}

type FrostInputProps = Omit<ComponentProps<"input">, "type" | "children"> & {
  type?: "text" | "email" | "search" | "tel" | "url" | "password";
};

export function FrostInput({ className = "", placeholder = " ", type = "text", ...props }: FrostInputProps) {
  return (
    <span className="relative block w-full rounded-[14px]">
      <input
        {...props}
        type={type}
        placeholder={placeholder || " "}
        className={`peer block h-11 w-full rounded-[inherit] bg-subtle px-3.5 text-base text-fg shadow-[inset_0_0_0_1px_var(--edge)] placeholder:text-fg-subtle disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${ring} ${className}`}
      />
      <FrostEdge onEmpty className="h-11 w-[min(28%,82px)]" />
    </span>
  );
}

export function FrostSwitch({ className = "", ...props }: Omit<ComponentProps<"input">, "type" | "role" | "children">) {
  return (
    <span className="relative inline-flex size-11 shrink-0 items-center">
      <input
        {...props}
        type="checkbox"
        role="switch"
        className={`peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed ${className}`}
      />
      <span
        aria-hidden
        className="pointer-events-none flex h-[26px] w-full items-center rounded-full bg-track-strong p-[3px] peer-checked:bg-[#47759c] peer-focus-visible:ring-2 peer-focus-visible:ring-select peer-focus-visible:ring-offset-2 peer-disabled:opacity-45 motion-safe:transition-colors peer-checked:*:translate-x-[18px] rtl:peer-checked:*:-translate-x-[18px] peer-checked:*:text-[#39688d]"
      >
        <span className="size-5 rounded-full text-transparent shadow-sm motion-safe:transition-[translate,color] motion-safe:duration-150">
          {/* Disc and flake are one drawing, so no zoom or scale can round them apart: the flake stays dead centre. */}
          <svg viewBox="0 0 20 20" className="block size-full">
            <circle cx="10" cy="10" r="10" fill="#fff" />
            <Snowflake x={2.5} y={2.5} size={15} />
          </svg>
        </span>
      </span>
    </span>
  );
}

export function FrostCard({ className = "", children, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={`relative isolate rounded-[24px] bg-surface p-5 text-fg shadow-[var(--shadow-card)] ${className}`}
    >
      <FrostEdge className="h-[78px] w-[min(38%,138px)]" />
      <div className="relative">{children}</div>
    </div>
  );
}

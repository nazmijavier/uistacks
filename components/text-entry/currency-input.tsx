"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type ComponentProps, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { Check, ChevronDown } from "lucide-react";

export interface CurrencyOption {
  /** ISO code, e.g. "USD". */
  code: string;
  /** e.g. "$". */
  symbol: string;
  /** e.g. "US dollar", shown in the menu. */
  name: string;
  /** Two-letter region code, e.g. "US". US, EU, GB, CA, AU, JP and MX show a round flag; any other shows the initials. */
  region: string;
  /** Replaces the round region mark (20 px), e.g. your own flag. */
  flag?: ReactNode;
  /** Decimal places. Default 2 (JPY uses 0). */
  decimals?: number;
}

export interface CurrencyInputProps extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "prefix" | "type"> {
  /** The amount as a number; null when empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  /** BCP 47 locale for grouping and the decimal mark, e.g. "id-ID" to type and read 1.234,56. Default "en-US". */
  locale?: string;
  /** The currencies in the menu. Default: USD, EUR, GBP, CAD, AUD, JPY, MXN. */
  currencies?: CurrencyOption[];
  currency?: string;
  defaultCurrency?: string;
  onCurrencyChange?: (code: string) => void;
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red. */
  error?: ReactNode;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: "USD", symbol: "$", name: "US dollar", region: "US" },
  { code: "EUR", symbol: "€", name: "Euro", region: "EU" },
  { code: "GBP", symbol: "£", name: "British pound", region: "GB" },
  { code: "CAD", symbol: "$", name: "Canadian dollar", region: "CA" },
  { code: "AUD", symbol: "$", name: "Australian dollar", region: "AU" },
  { code: "JPY", symbol: "¥", name: "Japanese yen", region: "JP", decimals: 0 },
  { code: "MXN", symbol: "$", name: "Mexican peso", region: "MX" },
];

const spring = { type: "spring", stiffness: 520, damping: 34 } as const;
const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
const comes = (reduce: boolean) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

/**
 * One press counts once. When it puts something else under the pointer, or closes what covered it, the second half of a
 * double press doesn't reach that: a quick press only counts while the control of the one before still stands there. And
 * Enter doesn't repeat while it is held, nor count twice when the first one moved the focus, so what gets the focus next
 * isn't pressed too.
 */
function useOnePress(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let last = { on: null as Element | null, here: false, at: 0, x: 0, y: 0 };
    const press = (e: globalThis.MouseEvent) => {
      if (!e.detail || !e.isTrusted) return; // a key or a script
      const el = e.target as Element;
      const here = !!root.current?.contains(el);
      const { on, at, x, y } = last;
      const quick = e.timeStamp - at < 500 && Math.hypot(e.clientX - x, e.clientY - y) < 20;
      if (on && (here || last.here) && quick && !on.contains(el) && !on.contains(document.elementFromPoint(x, y))) {
        e.preventDefault();
        e.stopPropagation();
      } else if (e.type === "click") {
        last = { on: el.closest("a, button, input, label, [role]") ?? el, here, at: e.timeStamp, x: e.clientX, y: e.clientY };
      }
    };
    let enter = { on: null as Element | null, here: false, at: 0 };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Enter") return void (enter.on = null);
      const el = e.target as Element;
      const here = !!root.current?.contains(el);
      const moved = enter.on !== null && el !== enter.on && e.timeStamp - enter.at < 300;
      if ((here || enter.here) && (e.repeat ? !(el === enter.on && el.tagName === "TEXTAREA") : moved)) {
        e.preventDefault();
        e.stopPropagation();
      } else if (!e.repeat) enter = { on: el, here, at: e.timeStamp };
    };
    const off = new AbortController();
    const to = { capture: true, signal: off.signal };
    window.addEventListener("mousedown", press, to);
    window.addEventListener("click", press, to);
    window.addEventListener("keydown", key, to);
    // The press may take the whole card away, so this listens for a moment longer.
    return () => void setTimeout(() => off.abort(), 500);
  }, [root]);
}

/** How a locale writes an amount: its decimal mark, its grouping, and the way back to a number. Digits stay 0-9. */
function notation(locale: string) {
  const latn = { numberingSystem: "latn" } as Intl.NumberFormatOptions;
  const dec = new Intl.NumberFormat(locale, { ...latn, minimumFractionDigits: 1 }).formatToParts(1.5).find((p) => p.type === "decimal")?.value ?? ".";
  const whole = new Intl.NumberFormat(locale, { ...latn, maximumFractionDigits: 0 });
  const mark = dec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const other = new RegExp(`[^\\d${mark}]`, "g");
  const marks = new RegExp(mark, "g");
  const counted = new RegExp(`[\\d${mark}]`);
  /** Groups the whole part and keeps what is typed after the decimal mark (up to `d` places). */
  const shape = (raw: string, d: number) => {
    const clean = raw.replace(other, "");
    const dot = d > 0 ? clean.indexOf(dec) : -1;
    const int = (dot >= 0 ? clean.slice(0, dot) : clean).replace(marks, "").replace(/^0+(?=\d)/, "");
    const frac = dot >= 0 ? clean.slice(dot + 1).replace(marks, "").slice(0, d) : "";
    const grouped = int ? whole.format(BigInt(int)) : "";
    return dot >= 0 ? `${grouped || "0"}${dec}${frac}` : grouped;
  };
  const parse = (text: string) => {
    const plain = (/[-\u2212]/.test(text) ? "-" : "") + text.replace(other, "").replace(dec, ".");
    return plain === "" ? null : Number(plain);
  };
  const full = (n: number, d: number) => n.toLocaleString(locale, { ...latn, minimumFractionDigits: d, maximumFractionDigits: d });
  return { dec, other, counted, shape, parse, full };
}

const UNION = (
  <>
    <rect width="20" height="20" fill="#012169" />
    <path d="M0 0L20 20M20 0L0 20" stroke="#fff" strokeWidth="4" />
    <path d="M0 0L20 20M20 0L0 20" stroke="#c8102e" strokeWidth="1.4" />
    <path d="M10 0V20M0 10H20" stroke="#fff" strokeWidth="5" />
    <path d="M10 0V20M0 10H20" stroke="#c8102e" strokeWidth="3" />
  </>
);

/** Simplified round flags for the default currencies, drawn on a 20 × 20 grid. */
const FLAGS: Record<string, ReactNode> = {
  US: (
    <>
      <rect width="20" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="20" height={20 / 13} fill="#b22234" />
      ))}
      <rect width="10" height={140 / 13} fill="#3c3b6e" />
      {[2.5, 5, 7.5].flatMap((x) => [2.7, 5.4, 8.1].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.6" fill="#fff" />))}
    </>
  ),
  EU: (
    <>
      <rect width="20" height="20" fill="#003399" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={10 + 5.4 * Math.cos((i * Math.PI) / 6)} cy={10 + 5.4 * Math.sin((i * Math.PI) / 6)} r="0.85" fill="#ffcc00" />
      ))}
    </>
  ),
  GB: UNION,
  CA: (
    <>
      <rect width="20" height="20" fill="#fff" />
      <rect width="5" height="20" fill="#d52b1e" />
      <rect x="15" width="5" height="20" fill="#d52b1e" />
      <path
        d="M10 4.8l1 2.3 1.6-.7-.5 2.8 1.8-.8-.5 1.6 1.4.7-2.4 1.7.3 1-2.3-.3v2.4h-.8v-2.4l-2.3.3.3-1-2.4-1.7 1.4-.7-.5-1.6 1.8.8-.5-2.8 1.6.7z"
        fill="#d52b1e"
      />
    </>
  ),
  AU: (
    <>
      <rect width="20" height="20" fill="#012169" />
      <svg width="10" height="10" viewBox="0 0 20 20">
        {UNION}
      </svg>
      <circle cx="5" cy="15" r="1.3" fill="#fff" />
      <circle cx="15" cy="4.5" r="0.8" fill="#fff" />
      <circle cx="12.5" cy="9.5" r="0.8" fill="#fff" />
      <circle cx="17.2" cy="8.6" r="0.8" fill="#fff" />
      <circle cx="15" cy="15.5" r="0.8" fill="#fff" />
    </>
  ),
  JP: (
    <>
      <rect width="20" height="20" fill="#fff" />
      <circle cx="10" cy="10" r="4.6" fill="#bc002d" />
    </>
  ),
  MX: (
    <>
      <rect width="20" height="20" fill="#fff" />
      <rect width="6.67" height="20" fill="#006847" />
      <rect x="13.33" width="6.67" height="20" fill="#ce1126" />
      <circle cx="10" cy="10" r="1.7" fill="#8c6a3b" />
    </>
  ),
};

function Region({ code, flag }: { code: string; flag?: ReactNode }) {
  const mark = flag ?? FLAGS[code];
  if (mark)
    return (
      // The hairline sits on top, so a white flag keeps its edge on a white menu.
      <span aria-hidden className="relative flex size-5 shrink-0 overflow-hidden rounded-full after:pointer-events-none after:absolute after:inset-0 after:rounded-full after:shadow-[inset_0_0_0_1px_var(--border-soft)] [&>svg]:size-full">
        {flag ?? (
          <svg viewBox="0 0 20 20" preserveAspectRatio="xMidYMid slice">
            {mark}
          </svg>
        )}
      </span>
    );
  return (
    <span aria-hidden className="grid h-5 min-w-6 shrink-0 place-items-center rounded-full bg-muted px-1 text-[12px] font-medium leading-4 text-fg-muted">
      {code}
    </span>
  );
}

/** One wording of the message. A leaving one no longer counts for the height, for a click or for a screen reader. */
function Words({ reduce, danger, children }: { reduce: boolean; danger: boolean; children: ReactNode }) {
  const here = useIsPresent();
  return (
    <motion.span
      inert={!here}
      // A new error mounts fresh as an alert, so a screen reader says it right away.
      role={danger ? "alert" : undefined}
      initial={{ opacity: 0 }}
      animate={comes(reduce)}
      exit={goes(reduce)}
      className={`min-w-0 self-start [&[inert]]:absolute [&[inert]]:inset-x-0 ${danger ? "text-danger-text" : "text-fg-muted"}`}
    >
      {children}
    </motion.span>
  );
}

/** The words under the field. A new wording takes the place of the old one, and the height eases from one to the other. */
function Message({ id, words, danger, reduce }: { id: string; words: ReactNode; danger: boolean; reduce: boolean }) {
  const box = useRef<HTMLParagraphElement>(null);
  const tall = useRef(0);
  const easing = useRef<Animation>(null);
  const goal = useRef(0);
  // A number inside the words changes where it stands.
  const turn = `${danger}${typeof words === "string" ? words.replace(/\d+/g, "#") : ""}`;
  useEffect(() => {
    const el = box.current!;
    // Hidden, it has no size, and the last one stays.
    const look = new ResizeObserver(() => el.offsetWidth && (tall.current = el.offsetHeight));
    look.observe(el);
    return () => look.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = box.current!;
    const from = tall.current;
    let to = 0;
    // The old height holds while the new one is measured. Without it the text below would hop.
    if (from) el.style.height = `${from}px`;
    for (const part of el.children as HTMLCollectionOf<HTMLElement>) if (!part.inert) to = part.offsetHeight;
    // Already on its way there, it goes on.
    if (to !== goal.current || easing.current?.playState !== "running") {
      easing.current?.cancel();
      if (from && to && from !== to && !reduce)
        easing.current = el.animate({ height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] }, { duration: 240, easing: "cubic-bezier(0.4, 0, 0.1, 1)" });
    }
    goal.current = to;
    el.style.height = "";
  }, [words, reduce]);
  return (
    <p ref={box} id={id} className="relative mt-1.5 grid grid-cols-[minmax(0,1fr)] text-[13px] leading-5">
      <AnimatePresence initial={false}>
        <Words key={turn} reduce={reduce} danger={danger}>
          {words}
        </Words>
      </AnimatePresence>
    </p>
  );
}

export function CurrencyInput({
  value,
  defaultValue = null,
  onValueChange,
  locale = "en-US",
  currencies = CURRENCIES,
  currency: currencyProp,
  defaultCurrency,
  onCurrencyChange,
  label,
  hint,
  error,
  className = "",
  id,
  disabled,
  readOnly,
  placeholder,
  onBlur,
  onPaste,
  "aria-describedby": describedBy,
  ...rest
}: CurrencyInputProps) {
  const reduce = useReduce();
  const card = useRef<HTMLDivElement>(null);
  useOnePress(card);
  const uid = useId();
  const inputId = id ?? `${uid}-input`;
  const msgId = `${uid}-message`;
  const [ownCurrency, setOwnCurrency] = useState(defaultCurrency ?? currencies[0].code);
  const current = currencies.find((c) => c.code === (currencyProp ?? ownCurrency)) ?? currencies[0];
  const d = current.decimals ?? 2;
  const fmt = useMemo(() => notation(locale), [locale]);
  const { dec, other, counted, shape, parse, full } = fmt;

  const [text, setText] = useState(defaultValue === null ? "" : full(defaultValue, d));
  // A new locale rewrites the text: read with the old marks, "1,234.56" would otherwise turn into 1.23456.
  const [wrote, setWrote] = useState(fmt);
  if (wrote !== fmt) {
    setWrote(fmt);
    const n = wrote.parse(text);
    setText(n === null ? "" : full(n, d));
  }
  // A controlled value that no longer matches the text wins (it was set from outside).
  const shown = value !== undefined && parse(text) !== value ? (value === null ? "" : full(value, d)) : text;

  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  // In a whole-unit currency, the text as it was when a decimal mark was typed at its end: digits typed after it are cents, and are dropped.
  const cents = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return;
    input.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [shown]);

  const commit = (next: string) => {
    setText(next);
    const n = parse(next);
    if (n !== parse(shown)) onValueChange?.(n);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => write(e.target.value, e.target.selectionStart ?? e.target.value.length);
  // Shapes the raw text and keeps the caret after the same digit.
  const write = (raw: string, at: number) => {
    if (d === 0) {
      // A whole-unit currency has no cents: a decimal mark typed at the end drops what is typed after it (1250.75 → 1,250);
      // one typed mid-amount is ignored. Deleting, typing elsewhere, blur or a new currency ends this.
      const i = raw.indexOf(dec);
      const appended = cents.current === shown && at === raw.length && raw.startsWith(shown) && !raw.slice(shown.length).replace(/\d/g, "");
      if (i >= 0 && !/\d/.test(raw.slice(i + 1))) {
        raw = raw.slice(0, i);
        at = Math.min(at, i);
        cents.current = shape(raw, d);
      } else if (appended) {
        raw = shown;
        at = shown.length;
      } else {
        cents.current = null;
        if (i >= 0) {
          raw = raw.slice(0, i) + raw.slice(i + 1);
          if (at > i) at--;
        }
      }
    }
    const next = shape(raw, d);
    // Put the caret back after the same number of digits and decimal marks.
    const keep = raw.slice(0, at).replace(other, "").length;
    let pos = 0;
    for (let seen = 0; pos < next.length && seen < keep; pos++) if (counted.test(next[pos])) seen++;
    if (next === shown && input.current) {
      // Only a separator was removed: nothing re-renders, so put the text and the caret back by hand.
      input.current.value = next;
      input.current.setSelectionRange(pos, pos);
    } else caret.current = pos;
    commit(next);
  };

  // --- currency menu ---
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const typed = useRef({ text: "", at: 0 });
  // The picked currency, until it stands. An app that controls it can refuse it, and then the amount stays as it is.
  const wanted = useRef("");

  const show = () => {
    setActive(Math.max(0, currencies.findIndex((c) => c.code === current.code)));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  const choose = (i: number) => {
    const c = currencies[i];
    if (currencyProp === undefined) setOwnCurrency(c.code);
    if (c.code !== current.code) {
      cents.current = null;
      wanted.current = c.code;
      onCurrencyChange?.(c.code);
    }
    close();
  };
  useLayoutEffect(() => {
    if (wanted.current !== current.code) return;
    wanted.current = "";
    // Re-shape the amount for the new number of decimals, rounded (1,250.75 → ¥1,251).
    const n = parse(shown);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the app answers with a new prop, and only then the amount may change
    if (n !== null) commit(full(n, d));
  });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, uid]);

  const onListKey = (e: KeyboardEvent<HTMLElement>) => {
    const k = e.key;
    const n = currencies.length;
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.min(n - 1, Math.max(0, a + (k === "ArrowDown" ? 1 : -1))));
    } else if (k === "Home" || k === "End") {
      e.preventDefault();
      setActive(k === "Home" ? 0 : n - 1);
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      choose(active);
    } else if (k === "Escape") {
      e.preventDefault();
      close();
    } else if (k === "Tab") {
      close(false);
    } else if (k.length === 1 && /[a-z]/i.test(k)) {
      // Type-ahead on the code or the name: letters within 600 ms build one query.
      const t = typed.current;
      t.text = e.timeStamp - t.at > 600 ? k : t.text + k;
      t.at = e.timeStamp;
      const q = t.text.toLowerCase();
      const i = currencies.findIndex((c) => c.code.toLowerCase().startsWith(q) || c.name.toLowerCase().startsWith(q));
      if (i >= 0) setActive(i);
    }
  };

  const message = error || hint;
  const edge = error ? "shadow-[0_0_0_1px_var(--danger)]" : "shadow-[var(--shadow-control)]";
  const ring = `has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-[var(--bg)] ${
    error ? "has-[input:focus-visible]:ring-[var(--danger)]" : "has-[input:focus-visible]:ring-[var(--select)]"
  }`;

  return (
    <div ref={card} className={`flex w-full max-w-[320px] flex-col ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 w-fit text-sm font-medium leading-5 text-fg">
          {label}
        </label>
      )}

      <div ref={root} className="relative">
        <div
          className={`flex h-9 items-center gap-2 rounded-[14px] bg-surface pl-1 pr-3 transition-[background-color,box-shadow,opacity] duration-150 ${edge} ${ring} ${
            disabled ? "cursor-not-allowed opacity-50" : "cursor-text"
          }`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !disabled) {
              e.preventDefault();
              input.current?.focus();
            }
          }}
        >
          <button
            ref={trigger}
            type="button"
            disabled={disabled || readOnly}
            role="combobox"
          aria-haspopup="listbox"
          aria-activedescendant={open ? `${uid}-opt-${active}` : undefined}
            aria-expanded={open}
            aria-controls={`${uid}-list`}
            aria-label={`Currency: ${current.code}, ${current.name}`}
            onClick={(e) => {
              // Safari never focuses a clicked button, so the keys below (Escape, arrows) would not reach it: focus it here.
              e.currentTarget.focus();
              if (open) close();
              else show();
            }}
            onKeyDown={(e) => {
            if (open) return onListKey(e);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show();
            }
          }}
            className={`flex h-7 shrink-0 items-center gap-1.5 rounded-[10px] px-1 text-[14px] font-medium leading-5 tracking-[-0.006em] text-fg disabled:cursor-not-allowed ${focusRing}`}
          >
            <Region code={current.region} flag={current.flag} />
            {/* Every three-letter code gets the same width, so a switch doesn't move the amount. */}
            <span className="min-w-[2.4em] tabular-nums">{current.code}</span>
            <motion.span aria-hidden animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="flex text-fg-subtle">
              <ChevronDown size={16} strokeWidth={1.5} />
            </motion.span>
          </button>

          <span aria-hidden className="h-5 w-px shrink-0 bg-border" />

          <span className="relative flex min-w-0 flex-1 items-center gap-1">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={current.symbol}
                aria-hidden
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { ...spring, delay: 0.08 } }}
                exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: reduce ? 0 : 0.1 } }}
                className="pointer-events-none min-w-[0.7em] shrink-0 text-[14px] font-medium leading-5 tracking-[-0.006em] text-fg-muted"
              >
                {current.symbol}
              </motion.span>
            </AnimatePresence>
            <input
              ref={input}
              id={inputId}
              inputMode={d > 0 ? "decimal" : "numeric"}
              autoComplete="off"
              value={shown}
              disabled={disabled}
              readOnly={readOnly}
              placeholder={placeholder ?? (d > 0 ? `0.${"0".repeat(d)}` : "0")}
              aria-invalid={error ? true : undefined}
              aria-describedby={[describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
              onChange={onChange}
              onPaste={(e) => {
                onPaste?.(e);
                if (e.defaultPrevented || d > 0) return;
                // A whole-unit currency drops a pasted fraction ("1,234.56" → 1,234) instead of joining its digits.
                const text = e.clipboardData.getData("text");
                if (!text.includes(dec)) return;
                e.preventDefault();
                const el = e.currentTarget;
                const start = el.selectionStart ?? el.value.length;
                const end = el.selectionEnd ?? start;
                const piece = text.slice(0, text.indexOf(dec));
                write(el.value.slice(0, start) + piece + el.value.slice(end), start + piece.length);
              }}
              onBlur={(e) => {
                cents.current = null;
                const n = parse(shown);
                if (n !== null) setText(full(n, d));
                onBlur?.(e);
              }}
              className="h-full w-full min-w-0 flex-1 bg-transparent text-[14px] pointer-coarse:text-[16px] font-medium leading-5 text-fg tabular-nums outline-none placeholder:font-medium placeholder:text-fg-subtle disabled:cursor-not-allowed"
              {...rest}
            />
          </span>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0, pointerEvents: "auto" }}
              exit={reduce ? { opacity: 0, pointerEvents: "none" } : { opacity: 0, scale: 0.96, y: -4, pointerEvents: "none", transition: { duration: 0.12 } }}
              transition={spring}
              // keeps focus on the trigger while the pointer picks an option
              onMouseDown={(e) => e.preventDefault()}
              className="absolute left-0 top-[calc(100%+6px)] z-30 w-full min-w-[260px] origin-top-left rounded-[16px] bg-surface p-1.5 shadow-[var(--shadow-overlay)] dark:bg-raised"
            >
              <div
                id={`${uid}-list`}
                role="listbox"
                aria-label="Currency"
                className="flex max-h-[280px] flex-col gap-0.5 overflow-y-auto outline-none"
              >
                {currencies.map((c, i) => {
                  const on = c.code === current.code;
                  return (
                    <div
                      key={c.code}
                      id={`${uid}-opt-${i}`}
                      role="option"
                      aria-selected={on}
                      onPointerMove={() => i !== active && setActive(i)}
                      onClick={() => choose(i)}
                      className={`flex min-h-9 cursor-pointer items-center gap-2.5 rounded-[12px] px-2.5 py-1.5 transition-colors ${i === active ? "bg-fg/5" : ""}`}
                    >
                      <Region code={c.region} flag={c.flag} />
                      <span className="w-10 shrink-0 text-[14px] font-medium leading-5 text-fg">{c.code}</span>
                      <span className="min-w-0 flex-1 truncate text-[13px] leading-5 text-fg-muted">{c.name}</span>
                      <span className="text-[13px] leading-5 text-fg-muted">{c.symbol}</span>
                      <span className="flex w-4 shrink-0 text-fg">{on && <Check size={16} strokeWidth={1.75} aria-hidden />}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            // A share of a grid row, not a measured height, so the page holds still when this closes above what is being read.
            initial={{ gridTemplateRows: "0fr", opacity: 0 }}
            animate={{ gridTemplateRows: "1fr", opacity: 1 }}
            exit={{ gridTemplateRows: "0fr", opacity: 0 }}
            transition={reduce ? { duration: 0 } : glide}
            className="grid grid-cols-[minmax(0,1fr)] overflow-hidden"
          >
            <div className="min-h-0 self-start">
              <Message id={msgId} words={message} danger={Boolean(error)} reduce={reduce} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

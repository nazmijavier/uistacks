"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ClipboardEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { CircleAlert, X } from "lucide-react";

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

export interface ChipInputSuggestion {
  /** What the chip stores, e.g. an email address. */
  value: string;
  /** The name on the chip and in the menu, e.g. "Maya Ortiz". */
  label?: string;
  /** Muted second line in the menu, e.g. the email or a team. */
  description?: string;
}

export interface ChipInputProps {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** People or tags offered while typing; the text matches their label and value. */
  suggestions?: ChipInputSuggestion[];
  /** Return false to mark a chip invalid (red). Defaults to an email check; pass null to accept any text, for tags. */
  validate?: ((value: string) => boolean) | null;
  /** The one-letter avatar on chips and in the menu (default true). */
  avatars?: boolean;
  label?: ReactNode;
  placeholder?: string;
  /** Helper text under the field. */
  hint?: ReactNode;
  /** Error text under the field. It replaces the hint and turns the edge red. */
  error?: ReactNode;
  disabled?: boolean;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  className?: string;
}

const spring = { type: "spring", stiffness: 520, damping: 34 } as const;
const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
const comes = (reduce: boolean) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;
const EMAILS = /[^\s<>,;"'()]+@[^\s<>,;"'()]+/g;
const icon16 = { size: 16, strokeWidth: 1.5 } as const;

/** Eases the height of a box from what it was to what it needs now, each time `turn` changes. */
function useEased<T extends HTMLElement>(turn: ReactNode, reduce: boolean, need: (el: HTMLElement) => number) {
  const box = useRef<T>(null);
  const tall = useRef(0);
  const easing = useRef<Animation>(null);
  const goal = useRef(0);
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
    // The old height holds while the new one is measured. Without it the text below would hop.
    if (from) el.style.height = `${from}px`;
    const to = need(el);
    // Already on its way there, it goes on.
    if (to !== goal.current || easing.current?.playState !== "running") {
      easing.current?.cancel();
      if (from && to && from !== to && !reduce)
        easing.current = el.animate({ height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] }, { duration: 240, easing: "cubic-bezier(0.4, 0, 0.1, 1)" });
    }
    goal.current = to;
    el.style.height = "";
  }, [turn, reduce, need]);
  return box;
}

/** What stays decides the height, not what is on its way out. */
const present = (el: HTMLElement) => {
  for (const part of el.children as HTMLCollectionOf<HTMLElement>) if (!part.inert) return part.offsetHeight;
  return 0;
};
/** The text comes last, on the last line, and 6 px of padding stand under it. */
const upToText = (el: HTMLElement) => {
  const last = el.lastElementChild as HTMLElement;
  return last.offsetTop + last.offsetHeight + 6;
};

/** Where everything in the field stands. */
const standing = (field: HTMLElement) => new Map(Array.from(field.children as HTMLCollectionOf<HTMLElement>, (el) => [el, { left: el.offsetLeft, top: el.offsetTop }]));

/** One wording of the message. A leaving one no longer counts for the height, for a click or for a screen reader. */
function Words({ reduce, className, children }: { reduce: boolean; className: string; children: ReactNode }) {
  const here = useIsPresent();
  return (
    <motion.span inert={!here} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)} className={`min-w-0 self-start [&[inert]]:absolute [&[inert]]:inset-x-0 ${className}`}>
      {children}
    </motion.span>
  );
}

/** The words under the field. A new wording takes the place of the old one, and the height eases from one to the other. */
function Message({ id, words, danger, reduce }: { id: string; words: ReactNode; danger: boolean; reduce: boolean }) {
  // A number inside the words changes where it stands.
  const turn = `${danger}${typeof words === "string" ? words.replace(/\d+/g, "#") : ""}`;
  const box = useEased<HTMLParagraphElement>(words, reduce, present);
  return (
    <p ref={box} id={id} className="relative mt-1.5 grid grid-cols-[minmax(0,1fr)] text-[13px] leading-5">
      <AnimatePresence initial={false}>
        <Words key={turn} reduce={reduce} className={danger ? "text-danger-text" : "text-fg-muted"}>
          {words}
        </Words>
      </AnimatePresence>
    </p>
  );
}

/** The menu keeps up with what is typed at once, and its height follows. On its way out it takes no more presses. */
function Rows({ turn, reduce, children }: { turn: string; reduce: boolean; children: ReactNode }) {
  const here = useIsPresent();
  const box = useEased<HTMLDivElement>(turn, reduce, present);
  return (
    <div ref={box} inert={!here}>
      {children}
    </div>
  );
}

export function ChipInput({
  value,
  defaultValue,
  onValueChange,
  suggestions = [],
  validate,
  avatars = true,
  label,
  placeholder = "Add an email…",
  hint,
  error,
  disabled = false,
  "aria-label": ariaLabel,
  className = "",
}: ChipInputProps) {
  const root = useRef<HTMLDivElement>(null);
  useOnePress(root);
  const uid = useId();
  const inputId = `${uid}-input`;
  const listId = `${uid}-list`;
  const msgId = `${uid}-message`;
  const reduce = !!useReduce();
  const inputRef = useRef<HTMLInputElement>(null);
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const chips = value ?? own;
  const [text, setText] = useState("");
  // A chip picked by Backspace or the arrows; the next Backspace removes it.
  const [selected, setSelected] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [said, setSaid] = useState("");

  const check = validate === undefined ? (v: string) => EMAIL.test(v) : validate;
  const valid = (v: string) => !check || check(v);
  const key = (v: string) => v.trim().toLowerCase();
  const known = new Map(suggestions.map((s) => [key(s.value), s]));
  const nameOf = (v: string) => known.get(key(v))?.label ?? v;

  const q = key(text);
  const taken = new Set(chips.map(key));
  const matches = q
    ? suggestions.filter((s) => !taken.has(key(s.value)) && (key(s.value).includes(q) || (s.label ? key(s.label).includes(q) : false))).slice(0, 5)
    : [];
  const showMenu = menu && matches.length > 0 && !disabled;
  const hot = Math.min(active, Math.max(matches.length - 1, 0));
  const invalidCount = chips.filter((c) => !valid(c)).length;
  const message = error || hint;

  const row = chips.map(key).join("\n");
  const field = useEased<HTMLDivElement>(row, reduce, upToText);
  // Chips and text glide along their line. What changes its line leaves there and comes on the other one, so no name is read through another.
  const places = useRef<ReturnType<typeof standing>>(null);
  const moves = useRef(new WeakMap<Element, Animation>());
  const count = useRef(chips.length);
  useLayoutEffect(() => {
    // Another width breaks the lines at other places.
    const look = new ResizeObserver(() => (places.current = standing(field.current!)));
    look.observe(field.current!);
    return () => look.disconnect();
  }, [field]);
  useLayoutEffect(() => {
    const before = places.current;
    const grew = chips.length > count.current;
    places.current = standing(field.current!);
    count.current = chips.length;
    if (!before || reduce) return;
    for (const [el, now] of places.current) {
      const was = before.get(el);
      if (!was || (was.left === now.left && was.top === now.top)) continue;
      const { transform, opacity } = getComputedStyle(el);
      const at = new DOMMatrixReadOnly(transform);
      const from = `translate(${was.left + at.e - now.left}px, ${was.top + at.f - now.top}px)`;
      const none = { transform: "none", opacity: 0 };
      moves.current.get(el)?.cancel();
      moves.current.set(
        el,
        // What was typed is a chip now, so the text only comes at its new place.
        grew && el === inputRef.current
          ? el.animate({ opacity: [0, 1] }, 160)
          : was.top === now.top && opacity === "1"
            ? el.animate({ transform: [from, "none"] }, { duration: 240, delay: 80, easing: "cubic-bezier(0.4, 0, 0.1, 1)", fill: "backwards" })
            : el.animate([{ transform: from, opacity }, { transform: from, opacity: 0, offset: 0.25 }, { ...none, offset: 0.25 }, { ...none, offset: 0.6 }, { ...none, opacity: 1 }], 400)
      );
    }
  }, [row, chips.length, field, reduce]);

  const commit = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const add = (raw: string[]) => {
    const next = [...chips];
    const added: string[] = [];
    for (const part of raw) {
      const t = part.trim();
      if (!t) continue;
      // A teammate typed by name or email becomes that teammate.
      const person = suggestions.find((s) => key(s.value) === key(t) || (s.label && key(s.label) === key(t)));
      const v = person?.value ?? t;
      if (next.some((c) => key(c) === key(v))) {
        setFlash(key(v));
        // A second duplicate restarts the flash instead of being cut short by the first timer.
        clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setFlash(null), 700);
        setSaid(`${nameOf(v)} is already added`);
        continue;
      }
      next.push(v);
      added.push(v);
    }
    if (added.length) {
      commit(next);
      setSaid(`Added ${added.map(nameOf).join(", ")}`);
    }
    setText("");
    setSelected(null);
    setActive(0);
  };

  const remove = (i: number) => {
    const v = chips[i];
    if (v === undefined) return;
    commit(chips.filter((_, j) => j !== i));
    setSaid(`Removed ${nameOf(v)}`);
    setSelected(null);
    inputRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // An IME is still composing (Enter picks a candidate, Escape drops it): the keys belong to it.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const el = e.currentTarget;
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    if (showMenu && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setActive((hot + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
    } else if (e.key === "Enter" || e.key === "," || e.key === ";") {
      // Return or a comma: the highlighted teammate if the menu is open, else the typed text.
      if (showMenu) {
        e.preventDefault();
        add([matches[hot].value]);
      } else if (text.trim()) {
        e.preventDefault();
        add([text]);
      } else if (e.key !== "Enter") e.preventDefault();
    } else if (e.key === "Escape") {
      if (showMenu) {
        e.preventDefault();
        setMenu(false);
      } else setSelected(null);
    } else if ((e.key === "Backspace" || e.key === "Delete") && selected !== null) {
      e.preventDefault();
      remove(selected);
    } else if (e.key === "Backspace" && atStart && chips.length) {
      // First Backspace picks the last chip, the second one removes it.
      e.preventDefault();
      setSelected(chips.length - 1);
      setSaid(`${nameOf(chips[chips.length - 1])} selected. Press Backspace to remove.`);
    } else if (e.key === "ArrowLeft" && atStart && chips.length) {
      e.preventDefault();
      const i = selected === null ? chips.length - 1 : Math.max(0, selected - 1);
      setSelected(i);
      setSaid(`${nameOf(chips[i])} selected. Press Backspace to remove.`);
    } else if (e.key === "ArrowRight" && selected !== null) {
      e.preventDefault();
      const i = selected + 1 < chips.length ? selected + 1 : null;
      setSelected(i);
      if (i !== null) setSaid(`${nameOf(chips[i])} selected. Press Backspace to remove.`);
    } else if (selected !== null && e.key.length === 1) setSelected(null);
  };

  // A pasted list ("a@x.com, b@y.com" or "Maya Ortiz <maya@…>; …") turns into chips; one word pastes as usual.
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const data = e.clipboardData.getData("text");
    const parts = check === null ? data.split(/[,;\n\t]+/) : (data.match(EMAILS) ?? data.split(/[\s,;]+/));
    if (parts.filter((p) => p.trim()).length < 2) return;
    e.preventDefault();
    add([...(text.trim() ? [text] : []), ...parts]);
  };

  const red = Boolean(error) || invalidCount > 0;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 };

  return (
    <div ref={root} className={`flex w-full flex-col transition-opacity duration-150 ${disabled ? "opacity-50" : ""} ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 w-fit text-sm font-medium leading-5 text-fg">
          {label}
        </label>
      )}

      <div className="relative">
        <div
          ref={field}
          onMouseDown={(e) => {
            // a press on the padding focuses the text
            if (e.target === e.currentTarget && !disabled) {
              e.preventDefault();
              inputRef.current?.focus({ preventScroll: true });
            }
          }}
          className={`flex min-h-10 w-full flex-wrap content-start items-center gap-1.5 rounded-[14px] bg-surface p-1.5 transition-[box-shadow] duration-150 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-[var(--bg)] ${
            red ? "shadow-[0_0_0_1px_var(--danger)] has-[input:focus-visible]:ring-[var(--danger)]" : "shadow-[var(--shadow-control)] has-[input:focus-visible]:ring-[var(--select)]"
          } ${disabled ? "cursor-not-allowed" : "cursor-text"}`}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {chips.map((c, i) => {
              const name = nameOf(c);
              const bad = !valid(c);
              return (
                <motion.span
                  key={key(c)}
                  initial={pop}
                  animate={{ opacity: 1, scale: 1, pointerEvents: "auto" }}
                  exit={{ ...pop, pointerEvents: "none", transition: goes(reduce).transition }}
                  transition={spring}
                  className={`inline-flex h-7 min-w-0 max-w-full items-center gap-1.5 rounded-full pr-1 text-[13px] leading-5 transition-shadow duration-150 ${avatars ? "pl-0.5" : "pl-2.5"} ${
                    bad ? "bg-danger-soft text-danger-text" : "bg-muted text-fg"
                  } ${selected === i ? "shadow-[0_0_0_2px_var(--select)]" : flash === key(c) ? "shadow-[0_0_0_2px_var(--track-strong)]" : ""}`}
                >
                  {avatars && (
                    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-[12px] font-medium shadow-[var(--shadow-hairline)]">
                      {bad ? <CircleAlert {...icon16} /> : name.trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="truncate">{name}</span>
                  {bad && <span className="sr-only">, {check === null ? "not valid" : "not a valid email"}</span>}
                  {/* Disabled it keeps its room, so the chips hold their width. */}
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${name}`}
                    onClick={() => remove(i)}
                    className={`disabled:invisible relative before:absolute before:-inset-1 before:content-[''] grid size-5 shrink-0 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--select)] ${bad ? "hover:bg-danger/15" : "text-fg-muted hover:bg-fg/10 hover:text-fg"}`}
                    >
                    <X {...icon16} />
                  </button>
                </motion.span>
              );
            })}
          </AnimatePresence>

          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-label={label ? undefined : ariaLabel}
            aria-expanded={showMenu}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showMenu ? `${uid}-option-${hot}` : undefined}
            aria-invalid={red || undefined}
            aria-describedby={message ? msgId : undefined}
            disabled={disabled}
            value={text}
            placeholder={placeholder}
            onChange={(e) => {
              const v = e.target.value;
              // Mobile keyboards can type a comma without a key event.
              if (/[,;]/.test(v)) add(v.split(/[,;]/));
              else {
                setText(v);
                setActive(0);
                setMenu(true);
              }
              setSelected(null);
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onFocus={() => setMenu(true)}
            onBlur={() => {
              setMenu(false);
              setSelected(null);
              if (text.trim()) add([text]);
            }}
            className="h-7 w-full min-w-[120px] flex-1 bg-transparent px-1.5 text-[14px] pointer-coarse:text-[16px] leading-5 text-fg outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed"
          />
        </div>

        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.12 } }}
              transition={spring}
              // keeps focus in the field while the pointer picks a teammate
              onMouseDown={(e) => e.preventDefault()}
              className="absolute inset-x-0 top-[calc(100%+6px)] z-30 origin-top rounded-[16px] bg-surface p-1.5 shadow-[var(--shadow-overlay)] dark:bg-raised dark:[--muted:color-mix(in_srgb,var(--fg)_10%,transparent)]"
            >
              <Rows turn={matches.map((s) => s.value).join("\n")} reduce={reduce}>
                <div role="listbox" id={listId} aria-label="Suggestions" className="flex flex-col gap-0.5">
                  {matches.map((s, i) => (
                    <div
                      key={s.value}
                      id={`${uid}-option-${i}`}
                      role="option"
                      aria-selected={i === hot}
                      onPointerMove={() => i !== hot && setActive(i)}
                      onClick={() => add([s.value])}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-[12px] px-2 py-1.5 transition-colors ${i === hot ? "bg-fg/5" : ""}`}
                    >
                      {avatars && (
                        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[12px] font-medium text-fg">
                          {(s.label ?? s.value).trim().charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] leading-5 text-fg">{s.label ?? s.value}</span>
                        {(s.description ?? (s.label ? s.value : undefined)) && (
                          <span className="block truncate text-[13px] leading-[18px] text-fg-muted">{s.description ?? s.value}</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </Rows>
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
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

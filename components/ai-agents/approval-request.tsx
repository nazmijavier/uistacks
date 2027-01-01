"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { CircleAlert, Landmark, LoaderCircle, ShieldCheck, Timer, TriangleAlert } from "lucide-react";

export type ApprovalStatus = "pending" | "approved" | "always" | "denied" | "expired";

/** Every word the card says by itself. */
export interface ApprovalLabels {
  low: string;
  medium: string;
  high: string;
  deny: string;
  always: string;
  once: string;
  /** What stands there after the answer. */
  denied: string;
  allowedAlways: string;
  allowed: string;
  expired: string;
  /** Read out while your app takes its time. */
  sending: string;
  /** Under the details when your app couldn't take the answer. */
  failed: string;
}

export interface ApprovalRequestProps {
  /** The agent and the app, above the title. */
  overline?: string;
  title: string;
  description?: string;
  /** A short red line about what can't be undone (high risk). */
  warning?: string;
  risk?: "low" | "medium" | "high";
  /** Shown with a timer under the details while the request is pending, e.g. "Expires in 9 min". Words only: your app sets `status` when the time is up. */
  expiry?: string;
  /** `mono` sets the value in the mono face, for a tool name such as `payments.create`. */
  details?: { label: string; value: string; mono?: boolean }[];
  icon?: ReactNode;
  /** Show the "Always allow" button. */
  allowAlways?: boolean;
  /** Your own words, e.g. { once: "Approve", deny: "Reject" }. The others stay as they are. */
  labels?: Partial<ApprovalLabels>;
  /** Set "expired" when the time is up: the buttons go and nothing can be decided. Your server refuses late answers too. */
  status?: ApprovalStatus;
  defaultStatus?: ApprovalStatus;
  /** Return a promise and the pressed button turns until it settles. If it fails, the card says so and asks again. */
  onApprove?: (scope: "once" | "always") => void | Promise<unknown>;
  onDeny?: () => void | Promise<unknown>;
  className?: string;
}

const LABELS: ApprovalLabels = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
  deny: "Deny",
  always: "Always allow",
  once: "Allow once",
  denied: "Denied",
  allowedAlways: "Always allowed for this tool",
  allowed: "Allowed once",
  expired: "Expired",
  sending: "Sending your answer",
  failed: "Your answer didn’t get through. Try again.",
};

const PILL = { low: "bg-muted text-fg-muted", medium: "bg-warning-soft text-warning-text", high: "bg-danger-soft text-danger-text" };

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

/** Reduced motion, read only after hydration so the server and the first client render match. */
const noSubscribe = () => () => {};
/** The card comes in when it turns up later, in a chat for example. In a page that opens with it, it is simply there. */
const useArrived = () => useSyncExternalStore(noSubscribe, () => true, () => false);
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

/** The decision mark: a check (allowed) or a cross (denied) that draws itself in. */
function DrawnMark({ kind, reduce }: { kind: "check" | "cross"; reduce: boolean }) {
  const draw = { initial: { pathLength: reduce ? 1 : 0 }, animate: { pathLength: 1 }, transition: { duration: reduce ? 0 : 0.24, ease: "easeOut" as const, delay: reduce ? 0 : 0.09 } };
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {kind === "check" ? (
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" {...draw} />
      ) : (
        <>
          <motion.path d="M6.5 6.5l11 11" {...draw} />
          <motion.path d="M17.5 6.5l-11 11" {...draw} />
        </>
      )}
    </svg>
  );
}

/** Its height eases to whatever is inside: in a narrow card the buttons take two rows and the decision takes one. */
function Grow({ reduce, children }: { reduce: boolean; children: ReactNode }) {
  const inside = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = inside.current;
    if (!el) return;
    // A width of 0 only means that the card is hidden, so the last height stays.
    const look = new ResizeObserver(([e]) => e.contentRect.width && setHeight(e.contentRect.height));
    look.observe(el);
    return () => look.disconnect();
  }, []);
  return (
    // The room around it is for the shadows and focus rings of the buttons.
    <div className={`mt-4 [clip-path:inset(-6px_-8px_-14px)] ${reduce ? "" : "transition-[height] duration-[240ms] ease-[cubic-bezier(0.4,0,0.1,1)]"}`} style={{ height }}>
      <div ref={inside} className="relative flex min-h-9 items-center gap-3">
        {children}
      </div>
    </div>
  );
}

// Release the action targets immediately, even while their last frame fades.
function Actions({ reduce, children, ref }: { reduce: boolean; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  const present = useIsPresent();
  return (
    <motion.div
      ref={ref}
      inert={!present}
      className="flex w-full flex-wrap items-center gap-1.5"
      initial={{ opacity: 0 }}
      // When a decision is taken back, the buttons wait until its line has gone.
      animate={{ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.09 }}
    >
      {children}
    </motion.div>
  );
}

// Press tints a ::before layer under the label (the kit button language); focus gets the select-blue ring.
const btn =
  "relative isolate h-9 shrink-0 whitespace-nowrap rounded-full px-3 text-[14px] @[400px]:px-3.5 font-medium outline-none transition active:scale-[0.97] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:opacity-0 before:transition-opacity focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]";
const secondary = `${btn} bg-surface text-fg shadow-[var(--shadow-btn-secondary)] dark:bg-raised after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--fg)_18%,transparent)] dark:after:opacity-100 before:bg-fg active:before:opacity-[0.08]`;
const primary = `${btn} text-[var(--inverse-fg)] shadow-[var(--shadow-btn-primary)] before:bg-[var(--inverse-fg)] active:before:opacity-[0.14]`;

export function ApprovalRequest({
  overline,
  title,
  description,
  warning,
  risk = "low",
  expiry,
  details,
  icon,
  allowAlways = true,
  labels,
  status: statusProp,
  defaultStatus = "pending",
  onApprove,
  onDeny,
  className = "",
}: ApprovalRequestProps) {
  const [inner, setInner] = useState<ApprovalStatus>(defaultStatus);
  const status = statusProp ?? inner;
  const high = risk === "high";
  const neutral = status === "denied" || status === "expired";
  const reduce = useReduce();
  const arrived = useArrived();
  const move = reduce ? { duration: 0 } : spring;
  const words = { ...LABELS, ...labels };
  const result = status === "approved" ? words.allowed : status === "always" ? words.allowedAlways : status === "denied" ? words.denied : status === "expired" ? words.expired : "";
  // The pressed button unmounts with the pending row: a focus in that row moves to the result line.
  const resultRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const line = resultRef.current;
    if (status !== "pending" && line?.parentElement?.contains(document.activeElement)) line.focus({ preventScroll: true });
  }, [status]);
  // The second half of a double press does nothing, also when the app answers late. Another button counts.
  const pressed = useRef({ on: "", at: -Infinity });
  const twice = (on: string, e: MouseEvent) => {
    const again = Boolean(e.detail) && pressed.current.on === on && e.timeStamp - pressed.current.at < 500;
    if (!again) pressed.current = { on, at: e.timeStamp };
    return again;
  };

  // Which button waits for the app, and whether the last answer got lost.
  const [waiting, setWaiting] = useState("");
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const answer = async (on: string, next: ApprovalStatus, tell: (() => void | Promise<unknown>) | undefined, e: MouseEvent) => {
    if (twice(on, e) || busy.current) return;
    setFailed(false);
    const reply = tell?.();
    if (reply instanceof Promise) {
      busy.current = true;
      setWaiting(on);
      const lost = await reply.then(() => false, () => true);
      busy.current = false;
      setWaiting("");
      if (lost) return setFailed(true);
    }
    setInner(next);
  };
  const approve = (scope: "once" | "always", e: MouseEvent) => answer(scope, scope === "once" ? "approved" : "always", onApprove && (() => onApprove(scope)), e);
  const lost = failed && status === "pending";

  /** The words of a button. While it waits they give way to a turning mark, and the button keeps its width. */
  const label = (on: string, text: string) => (
    <span className="grid place-items-center">
      <span className={`col-start-1 row-start-1 transition-opacity motion-reduce:transition-none ${waiting === on ? "opacity-0 duration-75" : "duration-200"}`}>{text}</span>
      <LoaderCircle
        size={16}
        strokeWidth={1.75}
        aria-hidden
        className={`col-start-1 row-start-1 transition-opacity duration-200 motion-reduce:transition-none ${waiting === on ? "animate-spin delay-100 motion-reduce:animate-none" : "opacity-0"}`}
      />
    </span>
  );
  // While one button waits, the others rest. The waiting one still takes a press (and does nothing with it): the second half of
  // a double press would land on the card behind it and take the focus away.
  const rest = (on: string) => (waiting && waiting !== on ? "pointer-events-none opacity-60" : "");

  const riskPill = (place: string) => (
    <span
      className={`h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm ${PILL[risk]} ${place}`}
    >
      {risk === "low" ? <ShieldCheck size={16} strokeWidth={1.5} /> : <TriangleAlert size={16} strokeWidth={1.5} />}
      {words[risk]}
    </span>
  );

  return (
    <motion.div
      initial={arrived && !reduce && { opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={move}
      // Enter doesn't repeat while it is held, so it decides once.
      onKeyDown={(e) => e.repeat && e.key === "Enter" && e.preventDefault()}
      // transform-none: a server-rendered card carries the slide-in offset before the preference can be read.
      className={`@container motion-reduce:transform-none! w-full max-w-[480px] rounded-[20px] bg-surface p-5 shadow-[var(--shadow-card)] ${className}`}
    >
      <div className="flex items-start gap-3">
        {/* The app tile stays neutral grey at every risk; the pill and the red line carry the warning . */}
        <div className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-subtle text-fg">
          {icon ?? <Landmark size={20} strokeWidth={1.5} />}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          {overline && <p className="text-[13px] font-medium text-fg-muted">{overline}</p>}
          <p className="mt-0.5 text-[17px] font-medium leading-6 text-fg">{title}</p>
          {/* A narrow card moves the risk pill under the title, so the overline and the title keep their words. */}
          {riskPill("mt-2 inline-flex @[400px]:hidden")}
        </div>
        {riskPill("mt-2 hidden @[400px]:inline-flex")}
      </div>

      {description && <p className="mt-3 text-base leading-[26px] text-fg-muted">{description}</p>}

      {warning && (
        <div className="mt-3 flex items-center gap-2.5 rounded-[14px] bg-danger-soft px-4 py-3 text-[15px] text-danger-text">
          <CircleAlert size={16} strokeWidth={1.5} className="shrink-0" />
          {warning}
        </div>
      )}

      {details && details.length > 0 && (
        // A narrow card tightens the label column; values wrap rather than cut a payee or an amount.
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 rounded-[18px] bg-subtle p-4 text-[15px] @[400px]:grid-cols-[minmax(96px,auto)_1fr] @[400px]:gap-x-6">
          {/* Rows settle in one after another as the request arrives; a changed value swaps in place. */}
          {details.map((d, i) => {
            const enter = { initial: arrived && (reduce ? { opacity: 0 } : { opacity: 0, y: 6 }), animate: { opacity: 1, y: 0 }, transition: reduce ? { duration: 0 } : { ...spring, delay: 0.04 + i * 0.035 } };
            return (
              <div key={keyAt(details.map((x) => x.label), i)} className="contents">
                <motion.dt {...enter} className="text-fg-muted">
                  {d.label}
                </motion.dt>
                <motion.dd {...enter} className={`relative min-w-0 break-words text-fg ${d.mono ? "font-mono text-[14px]" : ""}`}>
                  <span className="block">{d.value}</span>
                </motion.dd>
              </div>
            );
          })}
        </dl>
      )}

      {/* The expiry is a meta line of its own, so the three buttons always share one row. */}
      {/* A ticking expiry ("Expires in 8:41") changes in place each time it ticks. On a decision the line eases shut
          (its gap goes with it), so the card's real height eases: nothing around it snaps and nothing inside stretches. */}
      <AnimatePresence initial={false}>
        {expiry && status === "pending" && (
          <motion.div
            key="expiry"
            initial={{ gridTemplateRows: "0fr", opacity: 0 }}
            // Its words come once there is room for them.
            animate={{ gridTemplateRows: "1fr", opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.25, ease: [0.32, 0.72, 0, 1], opacity: { duration: 0.16, delay: 0.1 } } }}
            exit={{ gridTemplateRows: "0fr", opacity: 0 }}
            transition={reduce ? { duration: 0 } : { gridTemplateRows: { delay: status === "pending" ? 0 : 0.38, duration: 0.25, ease: [0.32, 0.72, 0, 1] }, opacity: { duration: 0.1 } }}
            className="grid grid-cols-[minmax(0,1fr)] overflow-hidden"
          >
            <div className="min-h-0 self-start">
              <p className="flex items-center gap-1 pt-3 text-[13px] text-fg-muted">
                <Timer size={16} strokeWidth={1.5} className="shrink-0" />
                <span className="h-5 leading-5 tabular-nums">{expiry}</span>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {lost && (
          <motion.div
            key="lost"
            initial={{ gridTemplateRows: "0fr", opacity: 0 }}
            animate={{ gridTemplateRows: "1fr", opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.22, ease: [0.32, 0.72, 0, 1], opacity: { duration: 0.16, delay: 0.1 } } }}
            exit={{ gridTemplateRows: "0fr", opacity: 0, transition: reduce ? { duration: 0 } : { duration: 0.22, ease: [0.32, 0.72, 0, 1], opacity: { duration: 0.08 } } }}
            className="grid grid-cols-[minmax(0,1fr)] overflow-hidden"
          >
            <div className="min-h-0 self-start">
              <p className="pt-3 text-[13px] leading-5 text-danger-text">{words.failed}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* relative: the leaving row (popLayout) is placed from this box, not from a moving card or the page. */}
      <Grow reduce={reduce}>
        <AnimatePresence mode="popLayout" initial={false}>
          {status === "pending" ? (
            // Deny on the left, the approvals on the right.
            <Actions key="pending" reduce={reduce}>
              <button
                type="button"
                aria-disabled={Boolean(waiting)}
                className={`${secondary} mr-auto ${rest("deny")}`}
                onClick={(e) => answer("deny", "denied", onDeny, e)}
              >
                {label("deny", words.deny)}
              </button>
              {allowAlways && !high && (
                <button type="button" aria-disabled={Boolean(waiting)} className={`${secondary} ${rest("always")}`} onClick={(e) => approve("always", e)}>
                  {label("always", words.always)}
                </button>
              )}
              <button
                type="button"
                aria-disabled={Boolean(waiting)}
                onClick={(e) => approve("once", e)}
                className={`${primary} ${rest("once")}`}
                style={{ backgroundImage: "var(--grad-primary)" }}
              >
                {label("once", words.once)}
              </button>
            </Actions>
          ) : (
            <motion.div
              key={status}
              ref={resultRef}
              tabIndex={-1}
              className={`flex min-h-9 items-center gap-2 rounded-full pl-2.5 pr-3.5 text-[14px] font-medium outline-none ${
                neutral ? "bg-muted text-fg-muted" : "bg-success-soft text-success-text"
              } ${status === "approved" ? "ml-auto" : status === "always" ? "mx-auto" : ""}`}
              initial={reduce ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.08 } }}
              style={{ transformOrigin: status === "approved" ? "right" : neutral ? "left" : "center" }}
              transition={reduce ? { duration: 0 } : { ...spring, delay: 0.075, opacity: { duration: 0.1, delay: 0.075 } }}
            >
              <span className="grid size-5 shrink-0 place-items-center">
                {status === "expired" ? <Timer size={16} strokeWidth={1.5} aria-hidden /> : <DrawnMark kind={status === "denied" ? "cross" : "check"} reduce={reduce} />}
              </span>
              <motion.span
                initial={reduce ? false : { opacity: 0, x: neutral ? -4 : 4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={reduce ? { duration: 0 } : { duration: 0.18, delay: 0.11, ease: "easeOut" }}
              >
                {result}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </Grow>
      <span className="sr-only" role="status" aria-live="polite">
        {result || (waiting ? words.sending : lost ? words.failed : "")}
      </span>
    </motion.div>
  );
}

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
export const DetailFeedback = createContext("");
type Summary = {
  title: string;
  state: string;
  meta: string;
  detail: string;
  unread?: number;
};
type Props<T> = {
  items: T[];
  label: string;
  summary: (item: T) => Summary;
  children: (item: T) => ReactNode;
  plain?: boolean;
  onFocusItem?: (id: string) => void;
};
export function Deck<T extends { id: string }>({
  items,
  label,
  summary,
  children,
  plain,
  onFocusItem,
}: Props<T>) {
  const root = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLElement>(null),
    savedY = useRef(0),
    restore = useRef(false),
    origin = useRef<HTMLButtonElement | null>(null);
  const [columns, resize] = useState(3),
    [offset, move] = useState(0),
    [active, focus] = useState("");
  const closing = useRef(false),
    motion = useRef<Animation[]>([]);
  const error = useContext(DetailFeedback);
  const selected = items.find((x) => x.id === active);
  const count = columns * 4,
    max = Math.max(0, Math.ceil(items.length / count) - 1);
  const page = Math.min(
    max,
    Math.floor(
      Math.max(0, selected ? items.indexOf(selected) : offset) / count,
    ),
  );
  const start = page * count;
  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (w) resize(w >= 780 ? 3 : w >= 500 ? 2 : 1);
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [plain]);
  function stop() {
    motion.current.forEach((a) => a.cancel());
    motion.current = [];
  }
  function animate(reverse: boolean) {
    stop();
    const box = root.current,
      d = panel.current,
      button = origin.current;
    if (
      !box ||
      !d ||
      !button?.isConnected ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !d.animate
    )
      return;
    const a = button.getBoundingClientRect(),
      b = d.getBoundingClientRect();
    const x = a.left + a.width / 2,
      y = a.top + a.height / 2;
    const frames = (
      el: Element,
      from: Keyframe,
      to: Keyframe,
      duration: number,
    ) => {
      // A lightly damped spring crosses its resting position before settling.
      const growing = el === d ? !reverse : reverse;
      const spring =
        "linear(0, .13 7%, .42 15%, .77 24%, .99 33%, 1.07 42%, 1.045 53%, .985 69%, 1.006 85%, 1)";
      const animation = el.animate(reverse ? [to, from] : [from, to], {
        duration: growing ? duration + 230 : duration,
        easing: growing
          ? CSS.supports("animation-timing-function", spring)
            ? spring
            : "cubic-bezier(.26,1.35,.44,1)"
          : "cubic-bezier(.36,0,.24,1)",
        fill: "both",
      });
      motion.current.push(animation);
      return animation;
    };
    for (const el of box.querySelectorAll<HTMLButtonElement>(".recordCard")) {
      const r = el.getBoundingClientRect(),
        dx = r.left + r.width / 2 - x,
        dy = r.top + r.height / 2 - y;
      const length = Math.hypot(dx, dy) || 1;
      frames(
        el,
        { opacity: 1, transform: "none" },
        {
          opacity: 0,
          transform:
            "translate(" +
            (dx / length) * 145 +
            "px," +
            (dy / length) * 145 +
            "px) scale(.86)",
        },
        el === button ? 120 : 320,
      );
    }
    return frames(
      d,
      {
        opacity: 0.32,
        transform:
          "translate(" +
          (x - b.left - b.width / 2) +
          "px," +
          (y - b.top - b.height / 2) +
          "px) scale(" +
          a.width / b.width +
          "," +
          a.height / b.height +
          ")",
      },
      { opacity: 1, transform: "none" },
      reverse ? 325 : 380,
    );
  }
  useLayoutEffect(() => {
    if (!active) {
      if (restore.current) {
        restore.current = false;
        window.scrollTo({ top: savedY.current, behavior: "instant" });
        (origin.current?.isConnected ? origin.current : root.current)?.focus({
          preventScroll: true,
        });
      }
      return;
    }
    if (!selected) {
      focus("");
      onFocusItem?.("");
      return;
    }
    const d = panel.current!;
    closing.current = false;
    d.querySelector<HTMLButtonElement>(".focusBar button")?.focus({
      preventScroll: true,
    });
    if (d.getBoundingClientRect().top < 0)
      d.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    const enter = animate(false);
    if (enter)
      enter.onfinish = () => {
        d.style.transform = "none";
        enter.cancel();
      };

    return () => {
      stop();
    };
  }, [active, !!selected]);
  function close() {
    if (closing.current) return;
    closing.current = true;
    const finish = () => {
      restore.current = true;
      move(start);
      stop();
      focus("");
      onFocusItem?.("");
    };
    const a = animate(true);
    if (a)
      Promise.all(motion.current.map((m) => m.finished)).then(finish, () => {});
    else finish();
  }
  if (plain) return <>{items.map(children)}</>;
  function turn(next: number) {
    move(next * count);
    root.current?.scrollIntoView({ block: "nearest" });
    root.current?.focus({ preventScroll: true });
  }
  return (
    <div
      className="recordDeck"
      ref={root}
      tabIndex={-1}
      aria-label={label}
      role="region"
    >
      {max > 0 && (
        <div className="deckPages">
          <span aria-live="polite">
            {start + 1}–{Math.min(start + count, items.length)} of{" "}
            {items.length}
          </span>
          <button
            type="button"
            aria-label={"Previous " + label}
            disabled={!!active || !page}
            onClick={() => turn(page - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            aria-label={"Next " + label}
            disabled={!!active || page === max}
            onClick={() => turn(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <div className="recordStage">
        <div
          inert={!!selected}
          className="recordGrid"
          style={{
            gridTemplateColumns: "repeat(" + columns + ",minmax(0,1fr))",
          }}
        >
          {items.slice(start, start + count).map((item) => {
            const s = summary(item);
            return (
              <button
                type="button"
                key={item.id}
                className="recordCard"
                aria-expanded={item.id === active}
                onClick={(e) => {
                  origin.current = e.currentTarget;
                  savedY.current = window.scrollY;
                  focus(item.id);
                  onFocusItem?.(item.id);
                }}
              >
                <span className="recordState">
                  {s.state}
                  {!!s.unread && <b>{s.unread} unread</b>}
                  <ArrowUpRight />
                </span>
                <strong title={s.title}>{s.title}</strong>
                <span title={s.meta}>{s.meta}</span>
                <span>{s.detail}</span>
              </button>
            );
          })}
        </div>
        {selected && (
          <section
            className="recordFocus"
            ref={panel}
            aria-label={summary(selected).title + " details"}
            onKeyDown={(e) => {
              if (
                e.key === "Escape" &&
                !e.defaultPrevented &&
                !document.querySelector("dialog[open]")
              ) {
                e.preventDefault();
                close();
              }
            }}
          >
            <div className="focusBar">
              <small>{label} / Details</small>
              <button type="button" aria-label="Close details" onClick={close}>
                Back to {label.toLowerCase()} <X />
              </button>
            </div>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <div className="recordBody">{children(selected)}</div>
          </section>
        )}
      </div>
    </div>
  );
}

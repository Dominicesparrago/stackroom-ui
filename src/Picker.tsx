import {
  useLayoutEffect,
  useRef,
  useState,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";

export function Picker({
  title,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { title: string }) {
  const source = useRef<HTMLSelectElement>(null),
    panel = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState(""),
    [query, search] = useState(""),
    [open, show] = useState(false);
  function sync() {
    setText(source.current?.selectedOptions[0]?.text || "Choose an option");
  }
  useLayoutEffect(() => {
    sync();
    const form = source.current?.form;
    const reset = () => queueMicrotask(sync);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  });
  useLayoutEffect(() => {
    if (!open) return;
    const d = panel.current!;
    d.showModal();
    (
      d.querySelector<HTMLElement>("input") ||
      d.querySelector<HTMLElement>("[aria-pressed=true]")
    )?.focus();
  }, [open]);
  const choices = open ? Array.from(source.current!.options) : [];
  const visible = choices.filter((o) =>
    o.text.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="pickTrigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={title + " · " + text}
        disabled={props.disabled}
        onClick={() => {
          search("");
          show(true);
        }}
      >
        <span>{text}</span>
        <ChevronDown />
      </button>
      <select
        {...props}
        ref={source}
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onInvalid={(e) => {
          e.preventDefault();
          trigger.current?.focus();
          trigger.current?.click();
        }}
      >
        {children}
      </select>
      {open &&
        createPortal(
          <dialog
            ref={panel}
            className="pickPanel"
            aria-label={title}
            onClose={() => show(false)}
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === panel.current) panel.current.close();
            }}
            onKeyDown={(e) => {
              const all = Array.from(
                panel.current!.querySelectorAll<HTMLButtonElement>(
                  ".pickList button:enabled",
                ),
              );
              if (!all.length) return;
              const i = all.indexOf(e.target as HTMLButtonElement);
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                all[
                  e.key === "ArrowDown"
                    ? (i + 1) % all.length
                    : i <= 0
                      ? all.length - 1
                      : i - 1
                ].focus();
              }
              if (
                i < 0 &&
                e.target instanceof HTMLInputElement &&
                e.key === "Enter"
              ) {
                e.preventDefault();
                all[0].click();
              }
            }}
          >
            <div>
              <div className="focusBar">
                <strong>{title}</strong>
                <button
                  type="button"
                  aria-label="Close choices"
                  onClick={() => panel.current?.close()}
                >
                  <X />
                </button>
              </div>
              {choices.length > 7 && (
                <input
                  type="search"
                  placeholder="Filter choices"
                  aria-label="Filter choices"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              )}
              <div className="pickList">
                {visible.map((o) => (
                  <button
                    type="button"
                    key={o.index}
                    disabled={o.disabled || (!!props.required && !o.value)}
                    aria-pressed={o.selected}
                    onClick={() => {
                      const select = source.current!;
                      panel.current?.close();
                      select.selectedIndex = o.index;
                      select.dispatchEvent(
                        new Event("change", { bubbles: true }),
                      );
                      sync();
                    }}
                  >
                    {o.text}
                    {o.selected && <Check />}
                  </button>
                ))}
                {!visible.length && <p>No matching choices.</p>}
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}

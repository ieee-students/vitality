import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

export type VitalityToolId = "sb" | "chapters";

export interface VitalityTool {
  id: VitalityToolId;
  label: string;
  description: string;
  to: string;
}

export const VITALITY_TOOLS: readonly VitalityTool[] = [
  {
    id: "sb",
    label: "Student Branch Vitality",
    description: "Vitality CSV, good standing, dissolution risk & rebates",
    to: "/",
  },
  {
    id: "chapters",
    label: "Chapter Vitality",
    description: "Society membership & vTools meetings for Section & SB chapters",
    to: "/sbc",
  },
];

export function BrandToolSwitcher({
  activeTool,
  homeTo,
}: {
  activeTool: VitalityToolId;
  homeTo?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const menuId = useId();

  const current = VITALITY_TOOLS.find((tool) => tool.id === activeTool) ?? VITALITY_TOOLS[0];

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const targetIndex = event.key === "ArrowUp" ? VITALITY_TOOLS.length - 1 : 0;
      requestAnimationFrame(() => itemRefs.current[targetIndex]?.focus());
    }
  }

  function onMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const focusedIndex = itemRefs.current.findIndex((item) => item === document.activeElement);
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (focusedIndex + delta + VITALITY_TOOLS.length) % VITALITY_TOOLS.length;
    itemRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="brand-group" ref={containerRef}>
      <Link to={homeTo ?? current.to} className="brand-logo-link" aria-label={`IEEE Students — ${current.label} overview`}>
        <img
          src={`${import.meta.env.BASE_URL}ieee-students.png`}
          alt="IEEE Students"
          width={201}
          height={81}
          className="brand-logo"
        />
      </Link>
      <span className="brand-separator" aria-hidden="true">
        ×
      </span>
      <div className="tool-switcher">
        <button
          ref={triggerRef}
          type="button"
          className={`tool-switcher-trigger${open ? " open" : ""}`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={`Switch tool, current: ${current.label}`}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={onTriggerKeyDown}
        >
          <span className="brand-text">{current.label}</span>
          <svg className="tool-switcher-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M5 6.25L8 3.25L11 6.25"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M5 9.75L8 12.75L11 9.75"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {open ? (
          <div id={menuId} className="tool-switcher-menu" role="menu" aria-label="Vitality tools" onKeyDown={onMenuKeyDown}>
            <div className="tool-switcher-heading" aria-hidden="true">
              Switch tool
            </div>
            {VITALITY_TOOLS.map((tool, index) => {
              const isCurrent = tool.id === current.id;
              return (
                <Link
                  key={tool.id}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  to={tool.to}
                  role="menuitemradio"
                  aria-checked={isCurrent}
                  className={`tool-switcher-item${isCurrent ? " active" : ""}`}
                  onClick={() => setOpen(false)}
                >
                  <span className="tool-switcher-check" aria-hidden="true">
                    {isCurrent ? (
                      <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M3.25 8.5L6.5 11.75L12.75 4.75"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : null}
                  </span>
                  <span className="tool-switcher-copy">
                    <span className="tool-switcher-label">{tool.label}</span>
                    <span className="tool-switcher-desc">{tool.description}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

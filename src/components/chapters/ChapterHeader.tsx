import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { formatWhen } from "../../domain/format";
import { useChapterState } from "../../state/ChapterState";
import { BrandToolSwitcher } from "../BrandToolSwitcher";

export function ChapterHeader() {
  const { model, membership, activity, remove } = useChapterState();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef<HTMLElement>(null);
  const removeRef = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const isHelp = pathname.endsWith("/how-to-export");
  const isUpdate = pathname.endsWith("/update");
  const isOverview = !isHelp && !isUpdate;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  async function confirmRemove() {
    removeRef.current?.close();
    setMenuOpen(false);
    await remove();
    navigate("/sbc");
  }

  return (
    <>
      <header className="app-header" ref={headerRef}>
        <div className="header-inner">
          <BrandToolSwitcher activeTool="chapters" />
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M3.5 5.5H16.5M3.5 10H16.5M3.5 14.5H16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            )}
          </button>
          <div id={menuId} className={`header-controls${menuOpen ? " mobile-open" : ""}`}>
            <nav className="header-nav" aria-label="Primary">
              <Link
                className={isOverview ? "nav-link active" : "nav-link"}
                to="/sbc"
                aria-current={isOverview ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                Overview
              </Link>
              <Link
                className={isHelp ? "nav-link active" : "nav-link"}
                to="/sbc/how-to-export"
                aria-current={isHelp ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                How to export
              </Link>
            </nav>
            {model ? (
              <div className="mobile-file-summary">
                <span className="mobile-file-kicker">Loaded data</span>
                <strong className="mobile-file-name">{model.society}</strong>
                <span className="mobile-file-meta">
                  {membership ? membership.fileName : "Membership not loaded"}
                  {activity ? ` · ${activity.year} activity` : " · Activity not loaded"}
                  {membership
                    ? ` · Loaded ${formatWhen(membership.importedAt)}`
                    : activity
                      ? ` · Loaded ${formatWhen(activity.importedAt)}`
                      : ""}
                </span>
              </div>
            ) : null}
            {model ? (
              <div className="header-actions">
                <Link
                  className={`button button-secondary button-compact${isUpdate ? " active" : ""}`}
                  to="/sbc/update"
                  aria-current={isUpdate ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  Update data
                </Link>
                <button
                  type="button"
                  className="button button-quiet button-compact"
                  onClick={() => {
                    setMenuOpen(false);
                    removeRef.current?.showModal();
                  }}
                >
                  Remove local data
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      <dialog ref={removeRef} className="confirm" aria-labelledby="remove-chapters-title">
        <h2 id="remove-chapters-title">Remove chapter data from this browser?</h2>
        <p>This deletes the membership file and the activity paste stored on this device. Student branch vitality data stays.</p>
        <div className="confirm-actions">
          <button type="button" className="button button-danger" onClick={() => void confirmRemove()}>
            Remove local data
          </button>
          <button type="button" className="button button-secondary" onClick={() => removeRef.current?.close()}>
            Cancel
          </button>
        </div>
      </dialog>
    </>
  );
}

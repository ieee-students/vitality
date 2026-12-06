import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { formatWhen } from "../domain/format";
import { scopeHomePath, scopePhrase } from "../domain/scope";
import { useAppState } from "../state/AppState";
import { BrandToolSwitcher } from "./BrandToolSwitcher";

function isCsv(file: File): boolean {
  return file.name.toLowerCase().endsWith(".csv") || file.type.includes("csv");
}

export function Header() {
  const { model, stored, replaceCsv, remove, clearError } = useAppState();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  const isExportPage = pathname === "/how-to-export";
  const homeTo = model ? scopeHomePath(model.scope) : "/";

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

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!isCsv(file)) return;
    setBusy(true);
    clearError();
    try {
      const csv = await file.text();
      const parsed = await replaceCsv(csv, file.name);
      setMenuOpen(false);
      if (parsed) navigate(scopeHomePath(parsed.scope));
    } finally {
      setBusy(false);
    }
  }

  async function confirmRemove() {
    dialogRef.current?.close();
    setMenuOpen(false);
    await remove();
    navigate("/");
  }

  return (
    <>
      <header className="app-header" ref={headerRef}>
        <div className="header-inner">
          <BrandToolSwitcher activeTool="sb" homeTo={homeTo} />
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
                className={isExportPage ? "nav-link" : "nav-link active"}
                to={homeTo}
                aria-current={isExportPage ? undefined : "page"}
                onClick={() => setMenuOpen(false)}
              >
                Overview
              </Link>
              <Link
                className={isExportPage ? "nav-link active" : "nav-link"}
                to="/how-to-export"
                aria-current={isExportPage ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                How to export
              </Link>
            </nav>
            {model && stored ? (
              <div className="mobile-file-summary">
                <span className="mobile-file-kicker">Loaded data</span>
                <strong className="mobile-file-name">{stored.fileName}</strong>
                <span className="mobile-file-meta">
                  {scopePhrase(model.scope, model.branches)} · Loaded {formatWhen(stored.importedAt)}
                </span>
              </div>
            ) : null}
            {model ? (
              <div className="header-actions">
                <button
                  type="button"
                  className="button button-secondary button-compact"
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                >
                  {busy ? "Reading…" : "Update data"}
                </button>
                <input
                  ref={inputRef}
                  className="file-input"
                  type="file"
                  accept=".csv,text/csv"
                  aria-label="Replacement vitality CSV"
                  onChange={(event) => {
                    void onFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  className="button button-quiet button-compact"
                  onClick={() => {
                    setMenuOpen(false);
                    dialogRef.current?.showModal();
                  }}
                >
                  Remove local data
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      <dialog ref={dialogRef} className="confirm" aria-labelledby="remove-data-title">
        <h2 id="remove-data-title">Remove the file from this browser?</h2>
        <p>This deletes the CSV stored on this device. Nothing is removed from Smartsheet.</p>
        <div className="confirm-actions">
          <button type="button" className="button button-danger" onClick={() => void confirmRemove()}>
            Remove local data
          </button>
          <button type="button" className="button button-secondary" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
        </div>
      </dialog>
    </>
  );
}

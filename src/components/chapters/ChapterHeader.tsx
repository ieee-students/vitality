import { useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useChapterState } from "../../state/ChapterState";
import { BrandToolSwitcher } from "../BrandToolSwitcher";

export function ChapterHeader() {
  const { model, remove } = useChapterState();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const removeRef = useRef<HTMLDialogElement>(null);
  const isHelp = pathname.endsWith("/how-to-export");
  const isUpdate = pathname.endsWith("/update");
  const isOverview = !isHelp && !isUpdate;

  async function confirmRemove() {
    removeRef.current?.close();
    await remove();
    navigate("/sbc");
  }

  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <BrandToolSwitcher activeTool="chapters" />
          <div className="header-controls">
            <nav className="header-nav" aria-label="Primary">
              <Link className={isOverview ? "nav-link active" : "nav-link"} to="/sbc" aria-current={isOverview ? "page" : undefined}>
                Overview
              </Link>
              <Link
                className={isHelp ? "nav-link active" : "nav-link"}
                to="/sbc/how-to-export"
                aria-current={isHelp ? "page" : undefined}
              >
                How to export
              </Link>
            </nav>
            {model ? (
              <div className="header-actions">
                <Link
                  className={`button button-secondary button-compact${isUpdate ? " active" : ""}`}
                  to="/sbc/update"
                  aria-current={isUpdate ? "page" : undefined}
                >
                  Update data
                </Link>
                <button type="button" className="button button-quiet button-compact" onClick={() => removeRef.current?.showModal()}>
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

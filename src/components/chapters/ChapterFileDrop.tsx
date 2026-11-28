import { useRef, useState, type DragEvent } from "react";

function isCsv(file: File): boolean {
  return file.name.toLowerCase().endsWith(".csv") || file.type.includes("csv");
}

export function ChapterFileDrop({
  busy,
  onFile,
}: {
  busy: boolean;
  onFile: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  function take(file: File | undefined) {
    if (!file) return;
    if (!isCsv(file)) {
      setLocalError("Choose the Chapter Summary CSV. If the download dialog offers Excel, choose CSV.");
      return;
    }
    setLocalError(null);
    onFile(file);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files[0]);
  }

  return (
    <div className="chapter-drop-slot">
      <div
        className={over ? "dropzone over" : "dropzone"}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <p className="drop-title">Drop the membership CSV here</p>
        <p>Member Count by Chapter by Grade, for one society.</p>
        <button type="button" className="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? "Reading…" : "Choose CSV"}
        </button>
        <input
          ref={inputRef}
          className="file-input"
          type="file"
          accept=".csv,text/csv"
          aria-label="Chapter membership CSV"
          onChange={(event) => {
            take(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {localError ? (
        <p className="form-error" role="alert">
          {localError}
        </p>
      ) : null}
    </div>
  );
}

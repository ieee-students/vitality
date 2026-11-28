import { CsvFormatError } from "../domain/errors";

export interface ActivityRow {
  name: string;
  prof: number;
  tech: number;
  nonTech: number;
  admin: number;
  hum: number;
  preU: number;
  total: number;
}

const EXPECTED = ["name", "prof", "tech", "non-tech", "admin", "hum", "pre-u", "total"];

function normalizeHeader(cell: string): string {
  return cell.trim().toLowerCase().replace(/\s+/g, "-");
}

function headerMatches(cells: string[]): boolean {
  const normalized = cells.map(normalizeHeader).filter((cell) => cell.length > 0);
  if (normalized.length < EXPECTED.length) return false;
  return EXPECTED.every((name, index) => {
    const cell = normalized[index];
    if (cell === name) return true;
    if (name === "non-tech" && cell === "nontech") return true;
    if (name === "pre-u" && cell === "preu") return true;
    return false;
  });
}

function parseEventCount(raw: string, context: string): number {
  const trimmed = raw.trim().replace(/,/g, "");
  if (!/^\d+$/.test(trimmed)) {
    throw new CsvFormatError(`"${raw.trim()}" is not a whole number of events (${context}).`);
  }
  return Number(trimmed);
}

function rowFrom(name: string, nums: number[]): ActivityRow {
  return {
    name,
    prof: nums[0],
    tech: nums[1],
    nonTech: nums[2],
    admin: nums[3],
    hum: nums[4],
    preU: nums[5],
    total: nums[6],
  };
}

export function parseActivityPaste(text: string): ActivityRow[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+$/, ""))
    .filter((line) => line.trim() !== "");
  if (lines.length === 0) {
    throw new CsvFormatError("The activity table is empty.");
  }
  const headerCells = lines[0].split("\t");
  if (!headerMatches(headerCells)) {
    throw new CsvFormatError(
      "Paste the vTools breakdown table, including the header Name, Prof, Tech, Non-Tech, Admin, Hum, Pre-U, and Total.",
    );
  }

  const body = lines.slice(1);
  const rows: ActivityRow[] = [];
  let index = 0;
  while (index < body.length) {
    const cells = body[index].split("\t");
    const inline = cells.slice(1).map((cell) => cell.trim()).filter((cell) => cell !== "");
    if (inline.length >= 7 && inline.slice(0, 7).every((cell) => /^\d+$/.test(cell.replace(/,/g, "")))) {
      const name = cells[0].trim();
      if (!name) throw new CsvFormatError("An activity row is missing its name.");
      rows.push(
        rowFrom(
          name,
          inline.slice(0, 7).map((cell) => parseEventCount(cell, name)),
        ),
      );
      index += 1;
      continue;
    }

    const name = cells[0].trim();
    if (!name) {
      index += 1;
      continue;
    }
    const nums: number[] = [];
    let cursor = index + 1;
    while (cursor < body.length && nums.length < 7 && !body[cursor].includes("\t") && /^\d+$/.test(body[cursor].trim().replace(/,/g, ""))) {
      nums.push(parseEventCount(body[cursor], name));
      cursor += 1;
    }
    if (nums.length !== 7) {
      throw new CsvFormatError(`Could not read seven event counts for "${name}".`);
    }
    rows.push(rowFrom(name, nums));
    index = cursor;
  }

  if (rows.length === 0) throw new CsvFormatError("The activity table has a header but no rows.");

  const byName = new Map<string, ActivityRow>();
  for (const row of rows) byName.set(row.name, row);
  return [...byName.values()];
}

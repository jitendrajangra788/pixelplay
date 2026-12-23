export type SpecRow = { label: string; value: string };

export const SPEC_PRESETS = [
  "Puzzle type",
  "Number of pieces",
  "Material",
  "Age range",
  "Difficulty level",
  "Colour",
  "Included components",
  "Country of origin",
] as const;

/** `Label: Value` lines become rows; lines without a label are kept as free-text notes. */
export function parseSpecs(text: string | null | undefined): { rows: SpecRow[]; notes: string[] } {
  const rows: SpecRow[] = [];
  const notes: string[] = [];
  for (const raw of (text ?? "").split(/\r?\n/)) {
    const line = raw.replace(/^[\s•*-]+/, "").trim();
    if (!line) continue;
    const match = line.match(/^([^:\t]{1,40})\s*[:\t]\s*(.+)$/);
    if (match && !/^https?$/i.test(match[1].trim())) rows.push({ label: match[1].trim(), value: match[2].trim() });
    else notes.push(line);
  }
  return { rows, notes };
}

export function serializeSpecs(rows: SpecRow[]) {
  return rows
    .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
    .filter((row) => row.value)
    .map((row) => (row.label ? `${row.label}: ${row.value}` : row.value))
    .join("\n");
}

function trimNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

export function dimensionsLabel(lengthMm: number | null, widthMm: number | null, heightMm: number | null) {
  const parts = [
    lengthMm ? `${trimNumber(lengthMm / 10)}L` : "",
    widthMm ? `${trimNumber(widthMm / 10)}W` : "",
    heightMm ? `${trimNumber(heightMm / 10)}H` : "",
  ].filter(Boolean);
  return parts.length ? `${parts.join(" x ")} Centimeters` : "";
}

export function weightLabel(grams: number | null) {
  if (!grams) return "";
  return grams >= 1000 ? `${trimNumber(grams / 1000)} Kilograms` : `${grams} Grams`;
}

type DetailSource = {
  brand: string;
  sku: string;
  specsText: string;
  weightGrams: number | null;
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  solveMinutes?: number | null;
  category?: { name: string } | null;
};

/** Amazon-style "Product details" rows: brand and category first, then admin specs, then size and weight. */
export function productDetailRows(puzzle: DetailSource) {
  const { rows, notes } = parseSpecs(puzzle.specsText);
  const taken = new Set(rows.map((row) => row.label.toLowerCase()));
  const out: SpecRow[] = [];
  const add = (label: string, value: string) => {
    if (value && !taken.has(label.toLowerCase())) {
      out.push({ label, value });
      taken.add(label.toLowerCase());
    }
  };
  add("Brand", puzzle.brand);
  add("Category", puzzle.category?.name ?? "");
  out.push(...rows);
  add("Product dimensions", dimensionsLabel(puzzle.lengthMm, puzzle.widthMm, puzzle.heightMm));
  add("Item weight", weightLabel(puzzle.weightGrams));
  add("Average solve time", puzzle.solveMinutes ? `${puzzle.solveMinutes} minutes` : "");
  add("SKU", puzzle.sku);
  return { rows: out, notes };
}

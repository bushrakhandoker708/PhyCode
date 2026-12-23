/** A spreadsheet must never run a cell as a formula, so a cell that starts like one is written as text. */
export const csvCell = (value: unknown) => {
  let text = value === undefined || value === null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

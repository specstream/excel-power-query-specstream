/**
 * SpecStream data list sample for Excel (Office Scripts): select a cell holding a list page such as
 * /data/bank-failures/state/texas, run the script, and its 10 newest rows land on a new sheet,
 * each with its source URL. No key needed. Every list: https://specstream.ai/data
 */
const API = "https://api.specstream.ai";

interface SpecStreamSample {
  title?: string;
  total_rows?: number;
  columns?: string[];
  rows?: { [column: string]: string | number | null }[];
  error?: { message?: string } | string;
}

async function main(workbook: ExcelScript.Workbook) {
  let page = workbook.getActiveCell().getText().trim() || "/data/bank-failures";
  if (page.indexOf("/data/") !== 0) page = "/data/" + page.replace(/^\/+|\/+$/g, "");

  const response = await fetch(`${API}/v1/data/lists/sample?page=${encodeURIComponent(page)}`, {
    headers: { Accept: "application/json" },
  });
  const reply: SpecStreamSample = await response.json();
  if (!response.ok) {
    const error = reply.error;
    throw new Error(`SpecStream answered HTTP ${response.status}: ${typeof error === "string" ? error : error?.message ?? ""}`);
  }
  const columns = reply.columns ?? [];
  if (!columns.length) throw new Error(`No list at ${page}. Find one at https://specstream.ai/data`);
  const rows: string[][] = [columns];
  for (const row of reply.rows ?? []) {
    rows.push(columns.map((column) => (row[column] === null || row[column] === undefined ? "" : String(row[column]))));
  }

  const name = ("SS " + page.replace(/^\/data\//, "").replace(/[\\\/\?\*\[\]:]/g, " ")).slice(0, 31).trim();
  const old = workbook.getWorksheet(name);
  if (old) old.delete();
  const sheet = workbook.addWorksheet(name);
  sheet.getRange("A1").setValues([[`${reply.title ?? page}: ${reply.total_rows ?? 0} rows, the newest ${rows.length - 1} shown. Whole list: https://specstream.ai${page}`]]);
  const table = sheet.getRange("A3").getResizedRange(rows.length - 1, columns.length - 1);
  table.setNumberFormat("@"); // ZIP codes, SEC CIKs and entity numbers keep their leading zeros
  table.setValues(rows);
  sheet.getRange("A3").getResizedRange(0, columns.length - 1).getFormat().getFont().setBold(true);
  sheet.activate();
}

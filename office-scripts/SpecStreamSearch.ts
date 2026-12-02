/**
 * SpecStream Search for Excel (Office Scripts): select a cell with a question, run the script,
 * and the live web results land on a "SpecStream Search" sheet with title, URL, snippet and date.
 * Fast tier: $1 per 1,000 searches, 937 ms median. https://specstream.ai/search-api
 *
 * The key is read from cell B1 of a sheet named "SpecStream Settings" (or set API_KEY below).
 * Create one under Agents & API at https://specstream.ai/workspace ($2 of free credit, no card).
 */
const API = "https://api.specstream.ai";
const API_KEY = "";
const RESULTS = 10;

interface SpecStreamSource {
  title: string | null;
  url: string | null;
  snippet: string | null;
  published?: string | null;
}

interface SpecStreamSearchReply {
  data?: {
    answer?: { value: string; page: string } | null;
    sources?: SpecStreamSource[];
  };
  error?: { message?: string } | string;
  detail?: string;
}

async function main(workbook: ExcelScript.Workbook) {
  const query = workbook.getActiveCell().getText().trim();
  if (!query) {
    throw new Error("Select a cell that holds your question, then run the script again.");
  }
  const settings = workbook.getWorksheet("SpecStream Settings");
  const key = (settings ? settings.getRange("B1").getText() : API_KEY).trim() || API_KEY;
  if (!key) {
    throw new Error("Add your SpecStream key in cell B1 of a sheet named SpecStream Settings. Create one under Agents & API at https://specstream.ai/workspace.");
  }

  const response = await fetch(`${API}/v1/web-search?q=${encodeURIComponent(query)}&num=${RESULTS}&speed=fast`, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
  });
  const reply: SpecStreamSearchReply = await response.json();
  if (!response.ok) {
    const error = reply.error;
    const message = (typeof error === "string" ? error : error?.message) || reply.detail || "";
    throw new Error(`SpecStream answered HTTP ${response.status}: ${message}`);
  }

  const answer = reply.data?.answer;
  const rows: string[][] = [["Title", "URL", "Snippet", "Published"]];
  for (const source of reply.data?.sources ?? []) {
    rows.push([source.title ?? "", source.url ?? "", source.snippet ?? "", source.published ?? ""]);
  }

  const old = workbook.getWorksheet("SpecStream Search");
  if (old) old.delete();
  const sheet = workbook.addWorksheet("SpecStream Search");
  sheet.getRange("A1:B1").setValues([["Question", query]]);
  sheet.getRange("A2:C2").setValues([["Answer", answer?.value ?? "No direct answer; see the results", answer?.page ?? ""]]);
  const table = sheet.getRange("A4").getResizedRange(rows.length - 1, rows[0].length - 1);
  table.setNumberFormat("@");
  table.setValues(rows);
  sheet.getRange("A4:D4").getFormat().getFont().setBold(true);
  sheet.getRange("A1:A2").getFormat().getFont().setBold(true);
  sheet.getRange("C:C").getFormat().setColumnWidth(420);
  sheet.getRange("C:C").getFormat().setWrapText(true);
  sheet.activate();
}

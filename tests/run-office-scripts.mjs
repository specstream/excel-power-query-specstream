// Compiles each Office Script with tsc (strict) against the ExcelScript signatures in excelscript.d.ts,
// then runs it with a mock workbook: against a local stub of the API's reply shapes (nulls included)
// and live on the no key list sample.
//   npm install typescript@5 && node tests/run-office-scripts.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import ts from 'typescript';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const files = ['SpecStreamSearch.ts', 'SpecStreamListSample.ts'].map((f) => path.join(root, 'office-scripts', f));
// Each Office Script is its own global script, so each is checked in its own program.
for (const file of files) {
  const program = ts.createProgram([file, path.join(root, 'tests', 'excelscript.d.ts')],
    { strict: true, noEmit: true, target: ts.ScriptTarget.ES2020, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'] });
  const problems = ts.getPreEmitDiagnostics(program);
  for (const d of problems) console.log(path.basename(file), ts.flattenDiagnosticMessageText(d.messageText, '\n'));
  assert.equal(problems.length, 0, 'tsc strict');
}
console.log('tsc strict: 0 errors');

function workbook(activeText, settingsKey) {
  const sheets = {};
  const range = (sheet, address) => ({
    getText: () => (address === 'B1' && sheet === 'SpecStream Settings' ? settingsKey : ''),
    getResizedRange: () => range(sheet, address + '+'),
    setValues: (v) => { sheets[sheet].values[address] = v; },
    setNumberFormat: (f) => { sheets[sheet].formats[address] = f; },
    getFormat: () => ({ getFont: () => ({ setBold() {} }), setColumnWidth() {}, setWrapText() {} }),
  });
  const make = (name) => (sheets[name] = { values: {}, formats: {}, getRange: (a) => range(name, a), delete() { delete sheets[name]; }, activate() {} });
  if (settingsKey !== undefined) make('SpecStream Settings');
  return { sheets, getActiveCell: () => ({ getText: () => activeText }), getWorksheet: (n) => sheets[n], addWorksheet: (n) => make(n) };
}

async function run(file, book, base) {
  let js = ts.transpile(fs.readFileSync(file, 'utf8'), { target: ts.ScriptTarget.ES2020 });
  js = js.replace('const API = "https://api.specstream.ai";', `const API = "${base}";`);
  const context = vm.createContext({ fetch, encodeURIComponent, String, Math, Error });
  vm.runInContext(js, context);
  await context.main(book);
}

// Arrays made inside the vm context have its prototypes, so compare their JSON.
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const seen = {};
const server = http.createServer((req, res) => {
  seen.url = req.url; seen.auth = req.headers.authorization;
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ data: { answer: null, sources: [{ url: 'https://example.org/a', title: null, snippet: 's', published: null }] } }));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const stub = `http://127.0.0.1:${server.address().port}`;

const noKey = workbook('eu ai act', undefined);
await assert.rejects(run(files[0], noKey, stub), /SpecStream Settings/);
const book = workbook('eu ai act', 'test_key');
await run(files[0], book, stub);
assert.equal(seen.auth, 'Bearer test_key');
assert.match(seen.url, /q=eu%20ai%20act&num=10&speed=fast/);
const out = book.sheets['SpecStream Search'];
same(out.values['A2:C2'], [['Answer', 'No direct answer; see the results', '']]);
same(out.values['A4+'], [['Title', 'URL', 'Snippet', 'Published'], ['', 'https://example.org/a', 's', '']]);
assert.equal(out.formats['A4+'], '@');
server.close();
console.log('stub search: passed');

if (process.argv.includes('--live-sample')) {
  const live = workbook('/data/business-registrations/texas');
  await run(files[1], live, 'https://api.specstream.ai');
  const sheet = live.sheets['SS business-registrations texas'];
  const rows = sheet.values['A3+'];
  assert.equal(rows.length, 11);
  assert.equal(sheet.formats['A3+'], '@');
  console.log(`live sample: ${sheet.values.A1[0][0]}; first entity number ${rows[1][rows[0].indexOf('Entity number')]}`);
}

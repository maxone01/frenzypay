import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const doc = readFileSync("docs/SUBMISSION.md", "utf8");
const between = (start: string, end: string): string => {
  const a = doc.indexOf(start), b = doc.indexOf(end);
  assert.ok(a >= 0 && b > a, `markers ${start} … ${end} missing`);
  assert.equal(doc.indexOf(start, a + 1), -1, `${start} appears twice`);
  return doc.slice(a + start.length, b).trim();
};

test("SUBMISSION.md: 'What did you build?' is 20–2000 characters and covers NEAR's role", () => {
  const d = between("<!-- desc:start -->", "<!-- desc:end -->");
  assert.ok(d.length >= 20 && d.length <= 2000, `length ${d.length}`);
  for (const s of ["NEAR Intents", "1Click", "intents.near", "sign"]) assert.ok(d.includes(s), `missing ${s}`);
});

test("SUBMISSION.md: X post draft is at most 280 characters, says Built at NEAR HACKATHON and links the repo", () => {
  const x = between("<!-- x:start -->", "<!-- x:end -->");
  assert.ok(x.length > 0 && x.length <= 280, `length ${x.length}`);
  assert.ok(x.includes("Built at NEAR HACKATHON"));
  assert.match(x, /https:\/\/github\.com\/\S+/);
});

test("SUBMISSION.md: tracks, deadline and no invented links", () => {
  for (const s of ["08 Real-World Money", "14 Nov 2026 23:59 UTC"]) assert.ok(doc.includes(s), s);
  // The treasury agent was removed; its tracks must not be claimed.
  for (const s of ["04 Autonomous Business", "06 AI Security & Defense", "NEAR AI"]) assert.ok(!doc.includes(s), s);
  // Each field is either a placeholder or a real value, never empty or an invented link.
  for (const f of ["Live app", "Demo video", "X demo post", "NEAR payout wallet"]) assert.match(doc, new RegExp(`^- ${f}: \\S.+$`, "m"), f);
  for (const m of doc.matchAll(/https?:\/\/\S+/g)) assert.ok(!/example\.(com|org)|your-|placeholder/i.test(m[0]), m[0]);
  for (const w of ["safe", "guaranteed", "insured"]) assert.ok(!new RegExp(`\\b${w}\\b`, "i").test(doc), w);
});

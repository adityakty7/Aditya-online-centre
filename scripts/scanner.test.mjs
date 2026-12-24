import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { full, inspect, scanRules, valid } from "../src/utils/scan.ts";
import {
  getServiceDocumentRequirements,
  validateFileForDocumentRequirement,
} from "../src/utils/rules.ts";

const rows = JSON.parse(readFileSync("scripts/public-catalogue.json"));
const licence = rows.find((s) => s.id === "srv-dl-renewal");
if (licence) {
  const doc = getServiceDocumentRequirements(licence).find(
    (d) => d.docId === "doc-driving-licence",
  );
  if (doc?.instructionsEn?.includes("front and back"))
    assert(scanRules(doc).sides);
}
const spec = (formats, labelEn = "Test sheet", instructionsEn = "") => ({
  docId: "demo",
  labelEn,
  labelHi: "नमूना",
  instructionsEn,
  allowedFormats: formats,
  maxSizeKb: 80,
});
assert(!scanRules(spec(["docx"])).enabled);
assert(!scanRules(spec(["pdf"], "Digitally signed PDF")).enabled);
assert(scanRules(spec(["pdf"])).pdf);
assert(!scanRules(spec(["jpg"], "Front", "Include both sides")).sides);
assert(scanRules(spec(["jpg", "pdf"], "Card", "Front and back")).sides);
assert.equal(scanRules(spec(["png"], "Signature")).policy.kind, "signature");
assert.equal(
  scanRules(spec(["jpg"], "Passport photo")).policy.kind,
  "portrait",
);
assert.equal(scanRules(null).policy.cap, 500000);
assert.equal(scanRules(spec(["pdf"])).policy.cap, 80000);
assert(
  !validateFileForDocumentRequirement(
    { name: "scan.jpg", size: 80000, type: "image/jpeg" },
    spec(["pdf"]),
  ).valid,
);
assert(valid(full()));
assert(
  !valid([
    [0, 0],
    [1, 1],
    [0, 1],
    [1, 0],
  ]),
);
assert(
  !valid([
    [0, 0],
    [1, 0],
    [1, 1],
    [1, 1],
  ]),
);
const pixels = new Uint8Array(160 * 200);
const analyse = (kind = "document") => inspect(pixels, 160, 200, kind);
assert.equal(analyse().warning, "dark");
pixels.fill(230);
assert.equal(analyse().warning, "blur");
assert.equal(analyse().suggest, undefined);
for (let i = 40; i < 95; i++) pixels[50 * 160 + i] = 0;
assert.equal(analyse("signature").warning, "");
pixels.fill(22);
for (let y = 15; y < 185; y++) pixels.fill(240, y * 160 + 15, y * 160 + 145);
assert(valid(analyse().suggest));
assert.equal(analyse("portrait").suggest, undefined);
assert.equal(analyse("signature").suggest, undefined);
pixels[0] = 180;
assert.equal(analyse().suggest, undefined);
console.log(
  "Scanner policy, corners, paper detection, signature, blur and lighting passed",
);

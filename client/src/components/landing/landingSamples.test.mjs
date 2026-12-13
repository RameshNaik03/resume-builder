import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { AUTHOR, ENTRY_FACTS, FACTS, HERO_IMAGE, PALETTE_COUNT, STEPS, TEMPLATE_COUNT } from "./landingSamples.js";
import { LAYOUTS } from "../../templates/registry.js";
import { PALETTES } from "../../templates/foundation/tokens.js";

// The landing page's facts must match the app: the numbers come from the template registry, and
// every screenshot it shows exists, has its size and alt text.

test("the numbers are the template picker's", () => {
  assert.equal(TEMPLATE_COUNT, LAYOUTS.length);
  assert.equal(PALETTE_COUNT, PALETTES.length);
  for (const layout of LAYOUTS) assert.equal(layout.templates.length, PALETTE_COUNT, `${layout.id} comes in every palette`);
  assert.equal(FACTS[0], `${LAYOUTS.length} layouts × ${PALETTES.length} colour palettes`);
  assert.match(STEPS[0].text, new RegExp(`^Choose from ${LAYOUTS.length} clean layouts, each in ${PALETTES.length} colour palettes`));
});

test("the sign-in pages' facts share the landing's numbers", () => {
  assert.deepEqual(ENTRY_FACTS, [FACTS[0], "ATS check against any job description", "Never adds a skill without asking"]);
});

test("'How it works' has three steps in order", () => {
  assert.deepEqual(
    STEPS.map((step) => step.title),
    ["Pick a template and fill in your details", "Paste the job and check your match", "Download the PDF and apply"]
  );
});

test("every screenshot exists, with its size and alt text", () => {
  for (const image of [HERO_IMAGE, ...STEPS.map((step) => step.image)]) {
    const file = new URL(`../../../public${image.src}`, import.meta.url);
    assert.ok(fs.existsSync(file), `${image.src} exists`);
    const bytes = fs.readFileSync(file);
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", `${image.src} is WebP`);
    // VP8X header: canvas width and height minus one, 24 bits each
    assert.equal(bytes.toString("ascii", 12, 16), "VP8X");
    assert.deepEqual([1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)], [image.width, image.height], `${image.src} size`);
    assert.ok(image.width <= 1200, `${image.src} is at most 1200px wide`);
    assert.ok(image.alt.length > 30, `${image.src} has a descriptive alt text`);
  }
});

test("the author's text and links", () => {
  assert.equal(AUTHOR.paragraphs.length, 2);
  for (const paragraph of AUTHOR.paragraphs) assert.doesNotMatch(paragraph, /PASTE|TODO|</, "no placeholder left");
  assert.deepEqual(
    AUTHOR.links.map((link) => link.href),
    ["https://github.com/RameshNaik03", "https://linkedin.com/in/ramesh-naik-142946280", "https://github.com/RameshNaik03/resume-builder"]
  );
});

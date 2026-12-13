import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cleanBibtex, convertCsvToBooktabs } from "../src/core/index.js";

const fixtures = new URL("./fixtures/", import.meta.url);
const benchmark = readFileSync(new URL("ml-benchmark.csv", fixtures), "utf8");

const snapshots = [
  ["ml-benchmark-ieee.tex", () => convertCsvToBooktabs(benchmark, { style: "ieee" })],
  ["ml-benchmark-nature-siunitx.tex", () => convertCsvToBooktabs(benchmark, {
    style: "nature",
    useSiunitx: true,
  })],
  ["messy-refs-cleaned.bib", () => {
    const references = readFileSync(new URL("messy-refs.bib", fixtures), "utf8");
    return cleanBibtex(references);
  }],
];

for (const [filename, convert] of snapshots) {
  test(`matches golden snapshot ${filename}`, () => {
    const expected = readFileSync(new URL(`snapshots/${filename}`, fixtures), "utf8");
    assert.equal(convert().output + "\n", expected);
  });
}

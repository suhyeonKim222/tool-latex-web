import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const site = new URL("https://quicktex.test/tool-latex-web/");
const page = new URL("index.html", site);
const read = path => readFileSync(new URL(path, root), "utf8");
const html = read("index.html");
const funnelUrl = "https://suhyeonkim222.github.io/kit-latex-python/";
const modes = ["csv", "bibtex"];
const voidTags = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));

// Read the relevant markup without installing a DOM or starting a server.
const elements = [];
const parents = [];
for (const match of html.matchAll(
  /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi,
)) {
  const [markup, closing, tagName, attributes] = match;
  if (!tagName) continue;
  const tag = tagName.toLowerCase();
  if (closing) {
    const element = parents.pop();
    assert.equal(element?.tag, tag, `Mismatched closing tag ${markup}`);
    element.content = html.slice(element.contentStart, match.index);
    continue;
  }

  const attrs = Object.fromEntries(Array.from(attributes.matchAll(
    /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g,
  ), ([, name, doubleQuoted, singleQuoted, bare]) => [
    name.toLowerCase(), doubleQuoted ?? singleQuoted ?? bare ?? "",
  ]));
  const element = { tag, attrs, parent: parents.at(-1), contentStart: match.index + markup.length };
  elements.push(element);
  if (!voidTags.has(tag)) parents.push(element);
}
assert.deepEqual(parents, [], "Unclosed HTML elements");

const byId = new Map(elements.filter(({ attrs }) => attrs.id).map(element => [element.attrs.id, element]));
const withRole = role => elements.filter(({ attrs }) => attrs.role === role);
const moduleScripts = elements.filter(({ tag, attrs }) => tag === "script" && attrs.type === "module");
const textContent = element => element?.content?.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

function inside(element, container) {
  for (let parent = element.parent; parent; parent = parent.parent) {
    if (parent === container) return true;
  }
  return false;
}

function localFile(reference, from) {
  assert.ok(reference?.trim(), `Empty resource reference in ${from.pathname}`);
  const resolved = new URL(reference, from);
  assert.ok(resolved.href.startsWith(site.href), `Nonlocal resource ${reference} in ${from.pathname}`);
  const pathname = resolved.pathname.slice(site.pathname.length);
  assert.ok(pathname, `Expected a file for ${reference} in ${from.pathname}`);
  assert.ok(statSync(new URL(pathname, root)).isFile(), `Expected a file at ${pathname}`);
  return pathname;
}

test("index provides a labeled input and output workspace for both modes", () => {
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<title>QuickTeX Web[^<]*<\/title>/);
  assert.match(html, /<h1>QuickTeX Web<\/h1>/);
  assert.match(html, /100% Client-Side • Zero Uploads/);
  assert.equal(byId.size, elements.filter(({ attrs }) => "id" in attrs).length, "IDs must be unique");
  const main = elements.find(({ tag }) => tag === "main");
  const skipLink = elements.find(({ tag }) => tag === "a");
  assert.equal(skipLink.attrs.href, `#${main.attrs.id}`);
  assert.ok(textContent(skipLink));
  assert.equal(main.attrs.tabindex, "-1");
  for (const mode of modes) {
    const panel = byId.get(`${mode}-panel`);
    assert.ok(panel && inside(panel, main));
    for (const name of ["input", "output", "file", "drop-zone", "sample", "clear", "copy", "download", "stats", "input-status", "status", "diagnostics-summary", "diagnostics"]) {
      const control = byId.get(`${mode}-${name}`);
      assert.ok(control && inside(control, panel), `${mode}-${name} belongs in its panel`);
    }
    for (const name of ["input", "output"]) {
      const editor = byId.get(`${mode}-${name}`);
      assert.equal(editor.tag, "textarea");
      const heading = byId.get(editor.attrs["aria-labelledby"]);
      assert.ok(heading && inside(heading, panel) && textContent(heading), `${mode}-${name} needs a label`);
    }
    assert.ok("readonly" in byId.get(`${mode}-output`).attrs);
    const picker = byId.get(`${mode}-file`);
    assert.equal(picker.attrs.type, "file");
    const label = elements.find(({ tag, attrs }) => tag === "label" && attrs.for === picker.attrs.id);
    assert.ok(textContent(label));
    assert.ok(textContent(byId.get(picker.attrs["aria-describedby"])));
    for (const option of elements.filter(element => element.attrs.name && inside(element, panel) &&
      ["input", "select"].includes(element.tag))) {
      assert.equal(option.parent.tag, "label", `${option.attrs.name} needs a label`);
      const labelText = option.parent.content.replace(/<select\b[^>]*>[\s\S]*?<\/select>/g, "").replace(/<[^>]*>/g, "");
      assert.ok(labelText.trim(), `${option.attrs.name} needs label text`);
    }
    for (const name of ["input-status", "status", "diagnostics-summary"]) {
      const { attrs } = byId.get(`${mode}-${name}`);
      assert.equal(attrs.role, "status");
      assert.equal(attrs["aria-atomic"], "true");
    }
    const diagnostics = byId.get(`${mode}-diagnostics`);
    assert.equal(diagnostics.tag, "ul");
    assert.equal(diagnostics.attrs.role, "list");
    assert.ok(!("aria-live" in diagnostics.attrs));
  }
});

test("ARIA tabs and panels have reciprocal links and a single initial tab stop", () => {
  const [tablist] = withRole("tablist");
  assert.equal(withRole("tablist").length, 1);
  assert.ok(tablist.attrs["aria-label"]?.trim());
  assert.equal(withRole("tab").length, modes.length);
  assert.equal(withRole("tabpanel").length, modes.length);
  for (const [index, mode] of modes.entries()) {
    const tab = byId.get(`${mode}-tab`);
    const panel = byId.get(`${mode}-panel`);
    const active = index === 0;
    assert.ok(inside(tab, tablist));
    assert.equal(tab.tag, "button");
    assert.equal(tab.attrs.role, "tab");
    assert.equal(tab.attrs["aria-controls"], panel.attrs.id);
    assert.equal(tab.attrs["aria-selected"], String(active));
    assert.equal(tab.attrs.tabindex ?? "0", active ? "0" : "-1");
    assert.equal(panel.attrs.role, "tabpanel");
    assert.equal(panel.attrs["aria-labelledby"], tab.attrs.id);
    assert.equal("hidden" in panel.attrs, !active);
  }
});

test("the kit-latex-python funnel opens safely in a new tab", () => {
  const links = elements.filter(({ tag, attrs }) => tag === "a" && attrs.href === funnelUrl);
  assert.equal(links.length, 1);
  assert.equal(links[0].attrs.target, "_blank");
  const rel = links[0].attrs.rel?.split(/\s+/) ?? [];
  assert.ok(rel.includes("noopener") && rel.includes("noreferrer"));
});

test("SEO metadata and structured data describe the guides and FAQ", () => {
  const head = elements.find(({ tag }) => tag === "head");
  const title = textContent(elements.find(element => element.tag === "title" && element.parent === head));
  const canonicalUrl = "https://suhyeonkim222.github.io/tool-latex-web/";
  const canonicals = elements.filter(({ tag, attrs, parent }) => tag === "link" && attrs.rel === "canonical" && parent === head);
  assert.deepEqual(canonicals.map(({ attrs }) => attrs.href), [canonicalUrl]);
  const meta = elements.filter(({ tag, parent }) => tag === "meta" && parent === head);
  for (const [attribute, key, expected] of [
    ["name", "description", /\S/],
    ["name", "viewport", "width=device-width, initial-scale=1"],
    ["property", "og:type", "website"],
    ["property", "og:site_name", "QuickTeX Web"],
    ["property", "og:title", title],
    ["property", "og:description", /\S/],
    ["property", "og:url", canonicalUrl],
    ["name", "twitter:card", "summary"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", /\S/],
  ]) {
    const matches = meta.filter(({ attrs }) => attrs[attribute] === key);
    assert.equal(matches.length, 1, `Expected one ${key} meta tag`);
    const { content } = matches[0].attrs;
    if (expected instanceof RegExp) assert.match(content, expected, key);
    else assert.equal(content, expected, key);
  }
  const scripts = elements.filter(({ tag, attrs }) => tag === "script" && attrs.type === "application/ld+json");
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].parent, head);
  const structured = JSON.parse(scripts[0].content);
  assert.equal(structured["@context"], "https://schema.org");
  const [software] = structured["@graph"].filter(item => item["@type"] === "SoftwareApplication");
  assert.equal(software?.name, "QuickTeX Web");
  assert.equal(software.url, canonicalUrl);
  assert.equal(software.offers?.price, "0");
  const [faq] = structured["@graph"].filter(item => item["@type"] === "FAQPage");
  assert.ok(faq);
  const visibleFaq = elements.filter(({ tag, parent }) => tag === "details" && parent.attrs["aria-labelledby"] === "faq-heading");
  assert.equal(visibleFaq.length, 3);
  assert.deepEqual(faq.mainEntity, visibleFaq.map(details => {
    const children = elements.filter(({ parent }) => parent === details);
    return {
      "@type": "Question",
      name: textContent(children.find(({ tag }) => tag === "summary")),
      acceptedAnswer: { "@type": "Answer", text: textContent(children.find(({ tag }) => tag === "p")) },
    };
  }));
  assert.ok(html.includes("How to convert a Pandas CSV to an IEEE booktabs LaTeX table"));
  assert.ok(html.includes("Clean Google Scholar BibTeX for Overleaf"));
});

test("page assets and the module graph use existing local files and no network APIs", () => {
  const pending = new Set();
  assert.equal(moduleScripts.length, 1);
  assert.equal(localFile(moduleScripts[0].attrs.src, page), "src/app.js");
  assert.ok(elements.some(({ tag, attrs }) => tag === "link" && attrs.rel === "stylesheet"));
  assert.ok(elements.some(({ tag, attrs }) => tag === "link" && attrs.rel === "icon"));

  const networkApi = /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/;
  assert.doesNotMatch(html, networkApi, "Network API in page markup or inline script");
  for (const { tag, attrs } of elements) {
    for (const attr of ["src", "poster", ...(tag === "link" ? ["href"] : [])]) {
      if (attr in attrs && !(tag === "link" && attrs.rel === "canonical")) pending.add(localFile(attrs[attr], page));
    }
    for (const attr of ["srcset", "imagesrcset"]) {
      if (attr in attrs) {
        for (const candidate of attrs[attr].split(",")) {
          pending.add(localFile(candidate.trim().split(/\s+/)[0], page));
        }
      }
    }
  }

  for (const path of pending) {
    const from = new URL(path, site);
    if (/\.[cm]?js$/.test(path)) {
      const source = read(path);
      assert.doesNotMatch(source, networkApi, `Network API in ${path}`);
      const imports = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']([^"']+)["']/g;
      for (const [, specifier] of source.matchAll(imports)) {
        assert.match(specifier, /^\.{1,2}\//, `Expected a relative module import in ${path}`);
        pending.add(localFile(specifier, from));
      }
    }
    if (path.endsWith(".css") || path.endsWith(".svg")) {
      const references = /url\(\s*["']?([^\s"'()]+)["']?\s*\)|@import\s+["']([^"']+)["']|\b(?:href|src)=["']([^"']+)["']/gi;
      for (const [, url, cssImport, attribute] of read(path).matchAll(references)) {
        const reference = url ?? cssImport ?? attribute;
        if (!reference.startsWith("#")) pending.add(localFile(reference, from));
      }
    }
  }
});

class Control extends EventTarget {
  constructor(element) {
    super();
    this.attrs = { ...element.attrs };
    this.hidden = "hidden" in element.attrs;
    this.tabIndex = Number(element.attrs.tabindex ?? 0);
    this.textContent = "";
    this.accept = element.attrs.accept;
    this.name = element.attrs.name;
    this.type = element.attrs.type;
    this.value = element.attrs.value ?? elements.find(
      ({ tag, parent }) => tag === "option" && parent === element,
    )?.attrs.value ?? "";
    this.checked = "checked" in element.attrs;
    this.disabled = "disabled" in element.attrs;
  }

  replaceChildren(...children) {
    this.children = children;
  }

  getAttribute(name) {
    return this.attrs[name];
  }

  setAttribute(name, value) {
    this.attrs[name] = value;
  }
}

test("the UI controller supports keyboard tabs, sample conversion, and status feedback", async t => {
  const controls = new Map(Array.from(byId, ([id, element]) => [id, new Control(element)]));
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let focusedControl;
  for (const mode of modes) {
    const tab = controls.get(`${mode}-tab`);
    tab.focus = () => { focusedControl = tab; };
    const panel = byId.get(`${mode}-panel`);
    controls.get(panel.attrs.id).querySelectorAll = selector => {
      assert.equal(selector, "select[name], input[name]");
      return elements.filter(element => element.attrs.name &&
        ["select", "input"].includes(element.tag) && inside(element, panel)).map(element => new Control(element));
    };
  }

  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  t.after(() => {
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else delete globalThis.document;
  });
  globalThis.document = {
    getElementById: id => controls.get(id),
    querySelectorAll: selector => {
      assert.equal(selector, '[role="tablist"] [role="tab"]');
      return withRole("tab").map(({ attrs }) => controls.get(attrs.id));
    },
    createElement: () => ({ dataset: {} }),
  };
  await import(new URL(localFile(moduleScripts[0]?.attrs.src, page), root));

  const csvTab = controls.get("csv-tab");
  const bibtexTab = controls.get("bibtex-tab");
  function checkSelection(activeMode) {
    for (const mode of modes) {
      const active = mode === activeMode;
      const tab = controls.get(`${mode}-tab`);
      assert.equal(tab.tabIndex, active ? 0 : -1);
      assert.equal(tab.getAttribute("aria-selected"), String(active));
      assert.equal(controls.get(`${mode}-panel`).hidden, !active);
    }
  }
  function press(tab, key, modifiers = {}) {
    const event = Object.assign(new Event("keydown", { cancelable: true }), { key, ...modifiers });
    tab.dispatchEvent(event);
    return event.defaultPrevented;
  }
  checkSelection("csv");
  for (const [from, key, to, mode] of [
    [csvTab, "ArrowLeft", bibtexTab, "bibtex"],
    [bibtexTab, "ArrowRight", csvTab, "csv"],
    [csvTab, "End", bibtexTab, "bibtex"],
    [bibtexTab, "Home", csvTab, "csv"],
  ]) {
    assert.ok(press(from, key));
    assert.equal(focusedControl, to);
    checkSelection(mode);
  }
  assert.equal(press(csvTab, "ArrowRight", { shiftKey: true }), false);
  assert.equal(press(csvTab, "Tab"), false);
  assert.equal(press(csvTab, "ArrowDown"), false);
  checkSelection("csv");

  for (const [mode, fixture, snapshot, stats] of [
    ["csv", "ml-benchmark.csv", "ml-benchmark-ieee.tex", "4 data rows, 6 columns"],
    ["bibtex", "messy-refs.bib", "messy-refs-cleaned.bib", "5 input entries, 4 output entries"],
  ]) {
    const control = name => controls.get(`${mode}-${name}`);
    control("tab").dispatchEvent(new Event("click"));
    checkSelection(mode);
    assert.equal(control("output").value, "");
    control("sample").dispatchEvent(new Event("click"));
    assert.equal(control("input").value, read(`tests/fixtures/${fixture}`));
    assert.equal(control("output").value + "\n", read(`tests/fixtures/snapshots/${snapshot}`));
    assert.equal(control("stats").textContent, stats);
    assert.equal(control("input-status").textContent, "Sample loaded.");
    assert.equal(control("copy").disabled, false);
    assert.equal(control("download").disabled, false);
  }
  assert.ok(controls.get("bibtex-diagnostics").children.some(item =>
    item.dataset.level === "info" && item.textContent.includes("Removed duplicate"),
  ));
  const diagnosticCount = controls.get("bibtex-diagnostics").children.length;
  const summary = controls.get("bibtex-diagnostics-summary");
  assert.equal(summary.textContent, "");
  t.mock.timers.tick(400);
  assert.equal(summary.textContent, `${diagnosticCount} diagnostic messages`);
  controls.get("bibtex-clear").dispatchEvent(new Event("click"));
  assert.equal(controls.get("bibtex-input-status").textContent, "Input and output cleared.");
  assert.equal(controls.get("bibtex-diagnostics").children.length, 0);
  t.mock.timers.tick(400);
  assert.equal(summary.textContent, "");
});

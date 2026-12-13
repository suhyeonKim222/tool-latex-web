import { cleanBibtex, convertCsvToBooktabs } from "./core/index.js";
import { messyRefsBib, mlBenchmarkCsv } from "./samples.js";

function countLabel(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function renderDiagnostics(list, warnings) {
  const items = warnings.map(({ level, message, line }) => {
    const item = document.createElement("li");
    item.className = "diagnostic";
    item.dataset.level = level;
    const location = line ? `, line ${line}` : "";
    item.textContent = `${level[0].toUpperCase()}${level.slice(1)}${location}: ${message}`;
    return item;
  });
  list.replaceChildren(...items);
}

function wirePanel(mode, { convert, sample, outputLabel, filename, summarize }) {
  const control = name => document.getElementById(`${mode}-${name}`);
  const panel = control("panel");
  const input = control("input");
  const output = control("output");
  const picker = control("file");
  const dropZone = control("drop-zone");
  const copy = control("copy");
  const download = control("download");
  const inputStatus = control("input-status");
  const status = control("status");
  const stats = control("stats");
  const diagnostics = control("diagnostics");
  const diagnosticsSummary = control("diagnostics-summary");
  const options = Array.from(panel.querySelectorAll("select[name], input[name]"));
  const acceptedExtensions = picker.accept.split(",");
  let fileReadVersion = 0;
  let statusVersion = 0;
  let diagnosticsTimer;

  function showStatus(message) {
    statusVersion++;
    status.textContent = message;
  }

  function render() {
    const values = Object.fromEntries(options.map(option => [
      option.name, option.type === "checkbox" ? option.checked : option.value,
    ]));
    const result = input.value ? convert(input.value, values) : null;
    output.value = result?.output ?? "";
    stats.textContent = result ? summarize(result.stats) : "";
    copy.disabled = download.disabled = !output.value;
    const warnings = result?.warnings ?? [];
    renderDiagnostics(diagnostics, warnings);
    const summary = warnings.length ? countLabel(warnings.length, "diagnostic message") : "";
    clearTimeout(diagnosticsTimer);
    if (diagnosticsSummary.textContent !== summary) {
      diagnosticsTimer = setTimeout(() => {
        diagnosticsSummary.textContent = summary;
      }, 400);
    }
    showStatus("");
  }

  function inputChanged() {
    fileReadVersion++;
    inputStatus.textContent = "";
    render();
  }

  async function loadFile(file) {
    if (!file) return;
    const version = ++fileReadVersion;
    const name = file.name.toLowerCase();
    if (!acceptedExtensions.some(extension => name.endsWith(extension))) {
      inputStatus.textContent = `Choose a supported file (${acceptedExtensions.join(", ")}).`;
      return;
    }

    inputStatus.textContent = `Reading ${file.name}…`;
    let text;
    try {
      text = await file.text();
    } catch {
      if (version === fileReadVersion) inputStatus.textContent = `Could not read ${file.name}.`;
      return;
    }
    if (version !== fileReadVersion) return;
    input.value = text;
    render();
    inputStatus.textContent = `Loaded ${file.name}.`;
  }

  input.addEventListener("input", inputChanged);
  for (const option of options) option.addEventListener("input", render);
  control("sample").addEventListener("click", () => {
    input.value = sample;
    inputChanged();
    inputStatus.textContent = "Sample loaded.";
  });
  control("clear").addEventListener("click", () => {
    input.value = "";
    inputChanged();
    inputStatus.textContent = "Input and output cleared.";
  });

  picker.addEventListener("change", () => {
    const file = picker.files[0];
    picker.value = "";
    void loadFile(file);
  });
  dropZone.addEventListener("dragover", event => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    dropZone.classList.add("is-dragover");
  });
  dropZone.addEventListener("dragleave", event => {
    if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove("is-dragover");
  });
  dropZone.addEventListener("drop", event => {
    dropZone.classList.remove("is-dragover");
    const files = event.dataTransfer.files;
    if (!files.length) return;
    event.preventDefault();
    if (files.length > 1) {
      fileReadVersion++;
      inputStatus.textContent = "Drop one file at a time.";
      return;
    }
    void loadFile(files[0]);
  });

  copy.addEventListener("click", async () => {
    showStatus("");
    const version = statusVersion;
    let message = `${outputLabel} copied to the clipboard.`;
    try {
      await navigator.clipboard.writeText(output.value);
    } catch {
      message = `Could not copy ${outputLabel}. Select the output and copy it manually.`;
    }
    if (version === statusVersion) showStatus(message);
  });

  download.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([output.value], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus(`Download started for ${filename}.`);
  });

  render();
}

const tabs = Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]'));

function selectTab(activeTab) {
  for (const tab of tabs) {
    const active = tab === activeTab;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destinations = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const nextTab = tabs[destinations[event.key]];
    selectTab(nextTab);
    nextTab.focus();
  });
}

wirePanel("csv", {
  convert: convertCsvToBooktabs,
  sample: mlBenchmarkCsv,
  outputLabel: "LaTeX",
  filename: "table.tex",
  summarize: ({ rows, cols }) => `${countLabel(rows, "data row")}, ${countLabel(cols, "column")}`,
});

wirePanel("bibtex", {
  convert: cleanBibtex,
  sample: messyRefsBib,
  outputLabel: "BibTeX",
  filename: "references.bib",
  summarize: ({ inputEntries, outputEntries }) =>
    `${countLabel(inputEntries, "input entry", "input entries")}, ${countLabel(outputEntries, "output entry", "output entries")}`,
});

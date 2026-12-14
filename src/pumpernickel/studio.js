import {
  EXAMPLE_EIRE_URL,
  STUDIO_VERSION,
  readEire,
  writeEire,
} from "./package.js";

const TYPES = [
  "heading",
  "paragraph",
  "image",
  "video",
  "audio",
  "quote",
  "divider",
  "button",
  "table",
  "code",
  "callout",
];

function uid() {
  return `e${Math.random().toString(36).slice(2, 10)}`;
}

function freshDoc() {
  const now = new Date().toISOString();
  return {
    id: uid(),
    title: "untitled document",
    layout: "flow",
    theme: { background: "#f8f8f6", foreground: "#111111" },
    created: now,
    modified: now,
    pages: [{ id: uid(), name: "page 1", elements: [] }],
  };
}

function createElement(type) {
  const base = { id: uid(), type, x: 50, y: 55, width: 320, align: "left" };
  const defaults = {
    heading: { text: "a rather important heading", size: 42 },
    paragraph: {
      text: "this is a paragraph. click here and write something. the document format is yours to command.",
      size: 16,
    },
    image: { asset: "", alt: "an image", width: 420 },
    video: { asset: "", alt: "video", width: 420 },
    audio: { asset: "", alt: "audio" },
    quote: { text: "a thoughtful quote. or something someone said about bread.", size: 20 },
    divider: {},
    button: { text: "click me", url: "https://eireq.github.io/pumpernickel" },
    table: {
      rows: [
        ["item", "description"],
        ["bread", "excellent"],
        ["more bread", "also excellent"],
      ],
    },
    code: { text: "// your code goes here\nconsole.log('hello, eire');" },
    callout: { text: "a little note. very important. probably about bread." },
  };
  return { ...base, ...defaults[type] };
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value, window.location.href);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    return "";
  }
  return "";
}

function downloadName(title) {
  const cleaned = String(title || "untitled")
    .replace(/[^a-z0-9_-]+/gi, "-")
    .replace(/^-|-$/g, "");
  return `${cleaned || "untitled"}.eire`;
}

export function mountStudio(root, options = {}) {
  const exampleUrl = options.exampleUrl || EXAMPLE_EIRE_URL;
  const ac = new AbortController();
  const { signal } = ac;
  let alive = true;

  const $ = (id) => {
    const node = root.querySelector(`#${id}`);
    if (!node) throw new Error(`missing #${id}`);
    return node;
  };

  let doc = freshDoc();
  let assets = {};
  let urls = new Map();
  let pageIndex = 0;
  let selectedId = null;
  let preview = false;
  let zoom = 100;
  let dirty = false;
  let loadTicket = 0;
  let pendingType = null;
  let assetCounter = 0;
  let toastTimer = 0;

  const status = $("status");
  const paper = $("paper");

  function on(node, type, fn) {
    node.addEventListener(type, fn, { signal });
  }

  function toast(message, error = false) {
    window.clearTimeout(toastTimer);
    status.textContent = message;
    status.classList.toggle("error", error);
    status.classList.add("show");
    if (!error) toastTimer = window.setTimeout(() => status.classList.remove("show"), 2200);
  }

  function page() {
    return doc.pages[pageIndex];
  }

  function assetUrl(path) {
    const blob = assets[path];
    if (!blob) return "";
    if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
    return urls.get(blob);
  }

  function clearAssets() {
    for (const url of urls.values()) URL.revokeObjectURL(url);
    urls = new Map();
    assets = {};
    assetCounter = 0;
  }

  function setModified() {
    dirty = true;
    loadTicket += 1;
    doc.modified = new Date().toISOString();
    renderInfo();
  }

  function confirmDiscard() {
    if (!dirty) return true;
    return window.confirm("discard unsaved changes?");
  }

  function select(id) {
    selectedId = id;
    if (preview) return;
    root.querySelectorAll(".element").forEach((node) => {
      node.classList.toggle("selected", node.dataset.id === id);
    });
    renderInspector();
  }

  function renderPages() {
    const host = $("pages");
    host.replaceChildren();
    doc.pages.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "page-row";
      const button = document.createElement("button");
      button.type = "button";
      button.className = index === pageIndex ? "current" : "other";
      button.textContent = `${index + 1}. ${item.name || `page ${index + 1}`}`;
      button.addEventListener("click", () => {
        pageIndex = index;
        selectedId = null;
        render();
      });
      row.append(button);
      if (doc.pages.length > 1) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "×";
        remove.title = "delete page";
        remove.addEventListener("click", () => {
          if (!window.confirm("delete this page?")) return;
          doc.pages.splice(index, 1);
          pageIndex = Math.max(0, Math.min(pageIndex, doc.pages.length - 1));
          selectedId = null;
          setModified();
          render();
        });
        row.append(remove);
      }
      host.append(row);
    });
  }

  function bindText(node, el) {
    node.contentEditable = preview ? "false" : "true";
    node.spellcheck = true;
    node.addEventListener("input", () => {
      el.text = node.textContent;
      setModified();
    });
    node.addEventListener("pointerdown", (event) => event.stopPropagation());
  }

  function mediaOrMissing(el, node, missing) {
    if (!assets[el.asset]) {
      const note = document.createElement("p");
      note.textContent = missing;
      return note;
    }
    return node;
  }

  function renderElement(el) {
    const wrap = document.createElement("div");
    wrap.className = `element${selectedId === el.id && !preview ? " selected" : ""}`;
    wrap.dataset.id = el.id;
    if (doc.layout !== "flow") {
      wrap.style.left = `${el.x || 0}px`;
      wrap.style.top = `${el.y || 0}px`;
      wrap.style.width = `${el.width || 320}px`;
    }
    wrap.style.textAlign = el.align || "left";

    if (el.type === "heading" || el.type === "paragraph") {
      const node = document.createElement(el.type === "heading" ? "h1" : "p");
      node.textContent = el.text || "";
      node.style.fontSize = `${el.size || (el.type === "heading" ? 42 : 16)}px`;
      bindText(node, el);
      wrap.append(node);
    } else if (el.type === "quote") {
      const node = document.createElement("blockquote");
      node.textContent = el.text || "";
      bindText(node, el);
      wrap.append(node);
    } else if (el.type === "image") {
      const image = document.createElement("img");
      image.alt = el.alt || "";
      image.draggable = false;
      image.src = assetUrl(el.asset);
      image.style.width = `${el.width || 420}px`;
      wrap.append(mediaOrMissing(el, image, "[image asset missing]"));
    } else if (el.type === "video") {
      const video = document.createElement("video");
      video.controls = true;
      video.src = assetUrl(el.asset);
      video.style.width = `${el.width || 420}px`;
      wrap.append(mediaOrMissing(el, video, "[video asset missing]"));
    } else if (el.type === "audio") {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.src = assetUrl(el.asset);
      wrap.append(mediaOrMissing(el, audio, "[audio asset missing]"));
    } else if (el.type === "divider") {
      wrap.append(document.createElement("hr"));
    } else if (el.type === "button") {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = el.text || "button";
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        if (preview) {
          const href = safeHttpUrl(el.url);
          if (href) window.open(href, "_blank", "noopener,noreferrer");
          return;
        }
        select(el.id);
      });
      wrap.append(button);
    } else if (el.type === "table") {
      const table = document.createElement("table");
      for (const [rowIndex, row] of (el.rows || []).entries()) {
        const tr = document.createElement("tr");
        for (const cell of row) {
          const td = document.createElement(rowIndex === 0 ? "th" : "td");
          td.textContent = cell;
          tr.append(td);
        }
        table.append(tr);
      }
      wrap.append(table);
    } else if (el.type === "code") {
      const pre = document.createElement("pre");
      pre.textContent = el.text || "";
      wrap.append(pre);
    } else if (el.type === "callout") {
      const node = document.createElement("div");
      node.className = "callout";
      node.textContent = el.text || "";
      bindText(node, el);
      wrap.append(node);
    } else {
      const note = document.createElement("p");
      note.textContent = `[${el.type || "unknown"}]`;
      wrap.append(note);
    }

    if (!preview) {
      wrap.addEventListener("click", (event) => {
        event.stopPropagation();
        select(el.id);
      });
      if (doc.layout !== "flow") enableDrag(wrap, el);
    }
    return wrap;
  }

  function enableDrag(node, el) {
    let start = null;
    node.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      if (event.target.closest("button,audio,video")) return;
      start = {
        x: event.clientX,
        y: event.clientY,
        left: el.x || 0,
        top: el.y || 0,
      };
      node.setPointerCapture(event.pointerId);
      node.classList.add("dragging");
    });
    node.addEventListener("pointermove", (event) => {
      if (!start) return;
      el.x = Math.max(0, start.left + ((event.clientX - start.x) * 100) / zoom);
      el.y = Math.max(0, start.top + ((event.clientY - start.y) * 100) / zoom);
      node.style.left = `${el.x}px`;
      node.style.top = `${el.y}px`;
    });
    node.addEventListener("pointerup", () => {
      if (!start) return;
      start = null;
      node.classList.remove("dragging");
      setModified();
    });
  }

  function renderInfo() {
    const info = $("docInfo");
    info.replaceChildren();
    const lines = [
      "EIRE 1.0",
      `pumpernickel ${STUDIO_VERSION}`,
      `${doc.pages.reduce((sum, item) => sum + item.elements.length, 0)} elements`,
      `${Object.keys(assets).length} assets`,
    ];
    lines.forEach((line, index) => {
      if (index) info.append(document.createElement("br"));
      info.append(line);
    });
  }

  function field(label, key, value, type = "text") {
    const wrap = document.createElement("div");
    wrap.className = "field";
    const name = document.createElement("label");
    name.textContent = label;
    const input = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
    if (type !== "textarea") input.type = type;
    input.value = value ?? "";
    input.addEventListener("input", () => {
      const el = page().elements.find((item) => item.id === selectedId);
      if (!el) return;
      el[key] = type === "number" ? Number(input.value) : input.value;
      setModified();
      renderPaperOnly();
    });
    wrap.append(name, input);
    return wrap;
  }

  function renderPaperOnly() {
    paper.querySelectorAll(".element").forEach((node) => {
      const el = page().elements.find((item) => item.id === node.dataset.id);
      if (el) node.replaceWith(renderElement(el));
    });
    renderInfo();
  }

  function renderInspector() {
    const host = $("inspector");
    const el = page().elements.find((item) => item.id === selectedId);
    host.replaceChildren();
    if (!el) {
      host.className = "inspector-empty";
      host.textContent = "select an element to edit its properties. click a block on the page.";
      return;
    }

    host.className = "";
    const type = document.createElement("div");
    type.className = "field";
    const typeLabel = document.createElement("label");
    typeLabel.textContent = "element type";
    const typeValue = document.createElement("strong");
    typeValue.textContent = el.type;
    type.append(typeLabel, typeValue);
    host.append(type);

    if (["heading", "paragraph", "quote", "button", "code", "callout"].includes(el.type)) {
      host.append(field("content", "text", el.text, "textarea"));
    }
    if (["heading", "paragraph", "quote"].includes(el.type)) {
      host.append(field("font size (px)", "size", el.size || 16, "number"));
    }
    if (["image", "video"].includes(el.type)) {
      host.append(field("width (px)", "width", el.width || 420, "number"));
    }
    if (el.type === "image") host.append(field("alt text", "alt", el.alt || ""));
    if (el.type === "button") host.append(field("link URL", "url", el.url || ""));
    if (el.type === "table") {
      const tableField = document.createElement("div");
      tableField.className = "field";
      const tableLabel = document.createElement("label");
      tableLabel.textContent = "rows (cells separated by |)";
      const tableInput = document.createElement("textarea");
      tableInput.value = (el.rows || []).map((row) => row.join(" | ")).join("\n");
      tableInput.addEventListener("input", () => {
        el.rows = tableInput.value.split("\n").map((line) => line.split("|").map((cell) => cell.trim()));
        setModified();
        renderPaperOnly();
      });
      tableField.append(tableLabel, tableInput);
      host.append(tableField);
    }

    const align = document.createElement("div");
    align.className = "field";
    const alignLabel = document.createElement("label");
    alignLabel.textContent = "alignment";
    const alignSelect = document.createElement("select");
    for (const value of ["left", "center", "right"]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      alignSelect.append(option);
    }
    alignSelect.value = el.align || "left";
    alignSelect.addEventListener("change", () => {
      el.align = alignSelect.value;
      setModified();
      renderPaperOnly();
    });
    align.append(alignLabel, alignSelect);
    host.append(align);

    if (doc.layout !== "flow") {
      const pos = document.createElement("div");
      pos.className = "field-row";
      pos.append(field("x position", "x", el.x || 0, "number"), field("y position", "y", el.y || 0, "number"));
      host.append(pos);
    }

    if (el.asset) {
      const hint = document.createElement("p");
      hint.className = "inspector-empty";
      hint.textContent = `asset: ${el.asset}`;
      host.append(hint);
    }
  }

  function render() {
    $("docTitle").value = doc.title;
    $("layout").value = doc.layout;
    $("bgColor").value = doc.theme.background || "#f8f8f6";
    $("textColor").value = doc.theme.foreground || "#111111";
    paper.className = `paper ${doc.layout}${preview ? " preview" : ""}`;
    paper.style.background = doc.theme.background;
    paper.style.color = doc.theme.foreground;
    paper.style.transform = `scale(${zoom / 100})`;
    paper.style.transformOrigin = "top center";
    $("zoomLabel").textContent = `${zoom}%`;
    $("pageLabel").textContent = `${pageIndex + 1} · ${doc.layout} · ${preview ? "preview" : "editing"}`;
    paper.replaceChildren();

    if (page().elements.length === 0 && doc.layout === "flow") {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = preview
        ? "this page is empty."
        : "your page is empty. add a heading, text, image, or suspicious quantity of bread.";
      paper.append(empty);
    }
    for (const el of page().elements) paper.append(renderElement(el));
    renderPages();
    renderInspector();
    renderInfo();
    $("previewBtn").textContent = preview ? "edit" : "preview";
  }

  function add(type) {
    if (!TYPES.includes(type) || preview) return;
    if (type === "image" || type === "video" || type === "audio") {
      pendingType = type;
      $("assetFile").accept = type === "image" ? "image/*" : type === "video" ? "video/*" : "audio/*";
      $("assetFile").click();
      return;
    }
    const el = createElement(type);
    page().elements.push(el);
    selectedId = el.id;
    setModified();
    render();
    toast(`${type} added`);
  }

  function applyPackage(parsed, name) {
    clearAssets();
    doc = parsed.doc;
    assets = parsed.assets;
    pageIndex = 0;
    selectedId = null;
    preview = false;
    dirty = false;
    render();
    toast(`opened ${name}`);
  }

  async function openBuffer(buffer, name, ticket = ++loadTicket) {
    try {
      const parsed = await readEire(buffer);
      if (!alive || ticket !== loadTicket) return;
      applyPackage(parsed, name);
    } catch (error) {
      if (!alive || ticket !== loadTicket) return;
      toast(`could not open EIRE file: ${error.message}`, true);
    }
  }

  async function openExample() {
    if (!confirmDiscard()) return;
    const ticket = ++loadTicket;
    toast("opening the example…");
    try {
      const response = await fetch(exampleUrl, { signal });
      if (!response.ok) throw new Error(`download failed (${response.status})`);
      if (!alive || ticket !== loadTicket) return;
      await openBuffer(await response.arrayBuffer(), "untitled-document.eire", ticket);
    } catch (error) {
      if (error.name === "AbortError" || !alive || ticket !== loadTicket) return;
      toast(`could not open the example: ${error.message}`, true);
    }
  }

  on($("assetFile"), "change", (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !pendingType) return;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `assets/${pendingType}/${(assetCounter += 1)}-${safeName}`;
    assets[path] = file;
    const el = createElement(pendingType);
    el.asset = path;
    el.alt = file.name;
    pendingType = null;
    page().elements.push(el);
    selectedId = el.id;
    setModified();
    render();
    toast(`asset added: ${file.name}`);
  });

  root.querySelectorAll("[data-add]").forEach((button) => {
    on(button, "click", () => add(button.dataset.add));
  });

  on($("docTitle"), "input", (event) => {
    doc.title = event.target.value;
    setModified();
  });
  on($("layout"), "change", (event) => {
    doc.layout = event.target.value;
    setModified();
    render();
  });
  on($("addPage"), "click", () => {
    doc.pages.push({ id: uid(), name: `page ${doc.pages.length + 1}`, elements: [] });
    pageIndex = doc.pages.length - 1;
    selectedId = null;
    setModified();
    render();
  });
  on($("deleteElement"), "click", () => {
    if (!selectedId) return;
    page().elements = page().elements.filter((el) => el.id !== selectedId);
    selectedId = null;
    setModified();
    render();
  });
  on($("bgColor"), "input", (event) => {
    doc.theme.background = event.target.value;
    paper.style.background = event.target.value;
    setModified();
  });
  on($("textColor"), "input", (event) => {
    doc.theme.foreground = event.target.value;
    paper.style.color = event.target.value;
    setModified();
  });
  on($("resetTheme"), "click", () => {
    doc.theme = { background: "#f8f8f6", foreground: "#111111" };
    setModified();
    render();
  });
  on($("zoomIn"), "click", () => {
    zoom = Math.min(150, zoom + 10);
    render();
  });
  on($("zoomOut"), "click", () => {
    zoom = Math.max(50, zoom - 10);
    render();
  });
  on($("previewBtn"), "click", () => {
    preview = !preview;
    selectedId = null;
    render();
  });
  on($("newBtn"), "click", () => {
    if (!confirmDiscard()) return;
    loadTicket += 1;
    clearAssets();
    doc = freshDoc();
    pageIndex = 0;
    selectedId = null;
    preview = false;
    dirty = false;
    render();
    toast("new document. fresh out of the oven.");
  });
  on($("exampleBtn"), "click", () => {
    openExample();
  });
  on($("openBtn"), "click", () => $("openFile").click());
  on($("openFile"), "change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !confirmDiscard()) return;
    await openBuffer(await file.arrayBuffer(), file.name);
  });
  on($("saveBtn"), "click", async () => {
    try {
      doc.modified = new Date().toISOString();
      const zip = await writeEire(doc, assets);
      const url = URL.createObjectURL(new Blob([zip], { type: "application/vnd.eire" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = downloadName(doc.title);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
      dirty = false;
      toast("saved. another loaf enters the world.");
    } catch (error) {
      toast(`save failed: ${error.message}`, true);
    }
  });
  on(paper, "click", (event) => {
    if (event.target !== paper) return;
    selectedId = null;
    renderInspector();
    paper.querySelectorAll(".element").forEach((node) => node.classList.remove("selected"));
  });
  on(root, "dragover", (event) => {
    if ([...event.dataTransfer.items].some((item) => item.kind === "file")) event.preventDefault();
  });
  on(root, "drop", async (event) => {
    const file = [...event.dataTransfer.files].find((item) => /\.(eire|zip)$/i.test(item.name));
    if (!file) return;
    event.preventDefault();
    if (!confirmDiscard()) return;
    await openBuffer(await file.arrayBuffer(), file.name);
  });

  render();
  if (options.openExample) openExample();

  return () => {
    alive = false;
    ac.abort();
    window.clearTimeout(toastTimer);
    clearAssets();
  };
}

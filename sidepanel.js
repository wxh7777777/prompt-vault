"use strict";

const PROMPTS_KEY = "promptVault.prompts.v1";
const SEEDED_KEY = "promptVault.seeded.v1";
const DB_NAME = "prompt-vault-db";
const DB_VERSION = 1;
const FILE_STORE = "files";

const textExtensions = new Set([
  "txt",
  "md",
  "markdown",
  "csv",
  "tsv",
  "json",
  "xml",
  "html",
  "htm",
  "css",
  "js",
  "ts",
  "py",
  "yml",
  "yaml",
  "log",
  "rtf"
]);

const seedPrompts = [
  {
    id: createId(),
    title: "深度总结",
    tags: ["总结", "阅读"],
    body: "请把下面内容总结成：\n1. 核心观点\n2. 关键证据\n3. 可执行行动\n4. 需要追问的问题\n\n请保持原文含义，不要扩写没有依据的信息。",
    createdAt: Date.now() - 3000,
    updatedAt: Date.now() - 3000
  },
  {
    id: createId(),
    title: "代码审查",
    tags: ["代码", "review"],
    body: "请以资深工程师的方式审查下面代码。优先指出真实 bug、边界条件、性能风险和缺失测试。请按严重程度排序，并给出具体修复建议。",
    createdAt: Date.now() - 2000,
    updatedAt: Date.now() - 2000
  },
  {
    id: createId(),
    title: "润色但不改意思",
    tags: ["写作", "中文"],
    body: "请润色下面这段文字，让表达更清楚、更自然，但不要改变事实、语气和原意。请先给出润色版，再列出你改动的主要原因。",
    createdAt: Date.now() - 1000,
    updatedAt: Date.now() - 1000
  }
];

const state = {
  prompts: [],
  files: [],
  filter: "all",
  query: "",
  editingId: null
};

const els = {
  statsLine: document.getElementById("statsLine"),
  searchInput: document.getElementById("searchInput"),
  clearSearchButton: document.getElementById("clearSearchButton"),
  filterButtons: Array.from(document.querySelectorAll("[data-filter]")),
  newPromptButton: document.getElementById("newPromptButton"),
  chooseFileButton: document.getElementById("chooseFileButton"),
  fileInput: document.getElementById("fileInput"),
  exportButton: document.getElementById("exportButton"),
  importButton: document.getElementById("importButton"),
  importInput: document.getElementById("importInput"),
  promptEditor: document.getElementById("promptEditor"),
  promptForm: document.getElementById("promptForm"),
  promptId: document.getElementById("promptId"),
  promptTitle: document.getElementById("promptTitle"),
  promptTags: document.getElementById("promptTags"),
  promptBody: document.getElementById("promptBody"),
  cancelPromptButton: document.getElementById("cancelPromptButton"),
  notice: document.getElementById("notice"),
  itemList: document.getElementById("itemList"),
  emptyState: document.getElementById("emptyState")
};

document.addEventListener("DOMContentLoaded", init);

async function init() {
  bindEvents();
  await ensureSeedData();
  await refreshData();
  render();
}

function bindEvents() {
  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value.trim().toLowerCase();
    render();
  });

  els.clearSearchButton.addEventListener("click", () => {
    els.searchInput.value = "";
    state.query = "";
    render();
  });

  for (const button of els.filterButtons) {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      render();
    });
  }

  els.newPromptButton.addEventListener("click", () => openPromptEditor());
  els.cancelPromptButton.addEventListener("click", closePromptEditor);
  els.promptForm.addEventListener("submit", savePromptFromForm);

  els.chooseFileButton.addEventListener("click", () => els.fileInput.click());
  els.fileInput.addEventListener("change", importSelectedFiles);

  els.exportButton.addEventListener("click", exportVault);
  els.importButton.addEventListener("click", () => els.importInput.click());
  els.importInput.addEventListener("change", importBackup);
}

async function ensureSeedData() {
  const data = await storageGet([PROMPTS_KEY, SEEDED_KEY]);
  if (!data[SEEDED_KEY] && !Array.isArray(data[PROMPTS_KEY])) {
    await storageSet({
      [PROMPTS_KEY]: seedPrompts,
      [SEEDED_KEY]: true
    });
  }
}

async function refreshData() {
  const data = await storageGet([PROMPTS_KEY]);
  state.prompts = Array.isArray(data[PROMPTS_KEY]) ? data[PROMPTS_KEY] : [];
  state.files = await getAllFiles();
  state.prompts.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  state.files.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function render() {
  renderStats();
  renderFilters();

  const items = getFilteredItems();
  els.itemList.replaceChildren(...items.map(renderItem));
  els.emptyState.classList.toggle("hidden", items.length !== 0);
}

function renderStats() {
  const fileSize = state.files.reduce((sum, file) => sum + (file.size || 0), 0);
  els.statsLine.textContent = `${state.prompts.length} prompts · ${state.files.length} files · ${formatBytes(fileSize)}`;
}

function renderFilters() {
  for (const button of els.filterButtons) {
    button.classList.toggle("active", button.dataset.filter === state.filter);
  }
}

function getFilteredItems() {
  const promptItems = state.prompts.map((prompt) => ({ type: "prompt", data: prompt }));
  const fileItems = state.files.map((file) => ({ type: "file", data: file }));
  let items = [...promptItems, ...fileItems];

  if (state.filter !== "all") {
    items = items.filter((item) => item.type === state.filter);
  }

  if (state.query) {
    items = items.filter((item) => searchableText(item).includes(state.query));
  }

  return items.sort((a, b) => getTimestamp(b) - getTimestamp(a));
}

function renderItem(item) {
  return item.type === "prompt" ? renderPromptCard(item.data) : renderFileCard(item.data);
}

function renderPromptCard(prompt) {
  const card = document.createElement("article");
  card.className = "item-card";
  card.dataset.type = "prompt";

  const head = document.createElement("div");
  head.className = "item-head";

  const titleRow = document.createElement("div");
  titleRow.className = "item-title-row";

  const title = document.createElement("h2");
  title.className = "item-title";
  title.textContent = prompt.title || "未命名 Prompt";

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = "Prompt";

  titleRow.append(title, badge);
  head.append(titleRow, renderMeta(`更新 ${formatDate(prompt.updatedAt || prompt.createdAt)}`));

  const tags = renderTags(prompt.tags || []);
  const body = document.createElement("div");
  body.className = "body-preview";
  body.textContent = prompt.body || "";

  const actions = document.createElement("div");
  actions.className = "card-actions";
  actions.append(
    makeButton("复制", () => copyText(prompt.body || "", "Prompt 已复制")),
    makeButton("编辑", () => openPromptEditor(prompt)),
    makeButton("删除", () => deletePrompt(prompt.id), "danger-action")
  );

  card.append(head);
  if (tags) {
    card.append(tags);
  }
  card.append(body, actions);
  return card;
}

function renderFileCard(file) {
  const card = document.createElement("article");
  card.className = "item-card";
  card.dataset.type = "file";

  const head = document.createElement("div");
  head.className = "item-head";

  const titleRow = document.createElement("div");
  titleRow.className = "item-title-row";

  const title = document.createElement("h2");
  title.className = "item-title";
  title.textContent = file.name || "未命名文件";

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = file.isText ? "文本" : "文件";

  titleRow.append(title, badge);
  head.append(titleRow, renderMeta(`${formatBytes(file.size)} · ${formatDate(file.createdAt)}`));

  const preview = document.createElement("div");
  preview.className = "body-preview";
  preview.textContent = file.isText
    ? compactText(file.text || "", 1200)
    : `${file.name}\n${file.type || "application/octet-stream"}\n${formatBytes(file.size)}`;

  const actions = document.createElement("div");
  actions.className = "card-actions";

  if (file.isText) {
    actions.append(makeButton("复制", () => copyText(file.text || "", "文件内容已复制")));
  } else {
    actions.append(makeButton("复制信息", () => copyText(fileSummary(file), "文件信息已复制")));
  }

  actions.append(
    makeButton("导出", () => downloadFile(file)),
    makeButton("删除", () => deleteFile(file.id), "danger-action")
  );

  card.append(head, preview, actions);
  return card;
}

function renderMeta(text) {
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = text;
  return meta;
}

function renderTags(tags) {
  const cleanTags = tags.map((tag) => tag.trim()).filter(Boolean);
  if (!cleanTags.length) {
    return null;
  }

  const row = document.createElement("div");
  row.className = "tag-row";
  for (const cleanTag of cleanTags) {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = cleanTag;
    row.append(tag);
  }
  return row;
}

function makeButton(label, onClick, className = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (className) {
    button.classList.add(className);
  }
  button.addEventListener("click", onClick);
  return button;
}

function openPromptEditor(prompt = null) {
  state.editingId = prompt?.id || null;
  els.promptId.value = prompt?.id || "";
  els.promptTitle.value = prompt?.title || "";
  els.promptTags.value = (prompt?.tags || []).join(", ");
  els.promptBody.value = prompt?.body || "";
  els.promptEditor.classList.remove("hidden");
  els.promptTitle.focus();
}

function closePromptEditor() {
  state.editingId = null;
  els.promptForm.reset();
  els.promptEditor.classList.add("hidden");
}

async function savePromptFromForm(event) {
  event.preventDefault();

  const now = Date.now();
  const id = els.promptId.value || createId();
  const nextPrompt = {
    id,
    title: els.promptTitle.value.trim(),
    tags: parseTags(els.promptTags.value),
    body: els.promptBody.value.trim(),
    createdAt: state.prompts.find((prompt) => prompt.id === id)?.createdAt || now,
    updatedAt: now
  };

  if (!nextPrompt.title || !nextPrompt.body) {
    showNotice("标题和内容不能为空", true);
    return;
  }

  const existingIndex = state.prompts.findIndex((prompt) => prompt.id === id);
  const prompts = [...state.prompts];
  if (existingIndex >= 0) {
    prompts[existingIndex] = nextPrompt;
  } else {
    prompts.unshift(nextPrompt);
  }

  await storageSet({ [PROMPTS_KEY]: prompts });
  await refreshData();
  closePromptEditor();
  render();
  showNotice("Prompt 已保存");
}

async function deletePrompt(id) {
  const prompt = state.prompts.find((item) => item.id === id);
  if (!prompt || !confirm(`删除「${prompt.title}」？`)) {
    return;
  }

  await storageSet({ [PROMPTS_KEY]: state.prompts.filter((item) => item.id !== id) });
  await refreshData();
  render();
  showNotice("Prompt 已删除");
}

async function importSelectedFiles() {
  const files = Array.from(els.fileInput.files || []);
  els.fileInput.value = "";
  if (!files.length) {
    return;
  }

  let saved = 0;
  for (const file of files) {
    const isText = isTextFile(file);
    const record = {
      id: createId(),
      name: file.name,
      type: file.type || guessMimeType(file.name),
      size: file.size,
      extension: getExtension(file.name),
      isText,
      createdAt: Date.now()
    };

    if (isText) {
      record.text = await file.text();
    } else {
      record.buffer = await file.arrayBuffer();
    }

    await putFile(record);
    saved += 1;
  }

  await refreshData();
  render();
  showNotice(`已保存 ${saved} 个文件`);
}

async function deleteFile(id) {
  const file = state.files.find((item) => item.id === id);
  if (!file || !confirm(`删除「${file.name}」？`)) {
    return;
  }

  await removeFile(id);
  await refreshData();
  render();
  showNotice("文件已删除");
}

function downloadFile(file) {
  const blob = file.isText
    ? new Blob([file.text || ""], { type: file.type || "text/plain" })
    : new Blob([file.buffer], { type: file.type || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name || "prompt-vault-file";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportVault() {
  const files = [];
  for (const file of state.files) {
    files.push({
      id: file.id,
      name: file.name,
      type: file.type,
      size: file.size,
      extension: file.extension,
      isText: file.isText,
      text: file.isText ? file.text || "" : undefined,
      base64: file.isText ? undefined : arrayBufferToBase64(file.buffer),
      createdAt: file.createdAt
    });
  }

  const backup = {
    exportedAt: new Date().toISOString(),
    version: 1,
    prompts: state.prompts,
    files
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `prompt-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showNotice("备份已导出");
}

async function importBackup() {
  const [file] = Array.from(els.importInput.files || []);
  els.importInput.value = "";
  if (!file) {
    return;
  }

  try {
    const backup = JSON.parse(await file.text());
    if (!Array.isArray(backup.prompts) && !Array.isArray(backup.files)) {
      throw new Error("Invalid backup format");
    }

    const promptMap = new Map(state.prompts.map((prompt) => [prompt.id, prompt]));
    for (const prompt of backup.prompts || []) {
      const id = prompt.id || createId();
      promptMap.set(id, {
        id,
        title: String(prompt.title || "导入的 Prompt"),
        tags: Array.isArray(prompt.tags) ? prompt.tags.map(String) : [],
        body: String(prompt.body || ""),
        createdAt: Number(prompt.createdAt || Date.now()),
        updatedAt: Number(prompt.updatedAt || Date.now())
      });
    }

    await storageSet({ [PROMPTS_KEY]: Array.from(promptMap.values()) });

    for (const fileRecord of backup.files || []) {
      const record = {
        id: fileRecord.id || createId(),
        name: String(fileRecord.name || "imported-file"),
        type: String(fileRecord.type || "application/octet-stream"),
        size: Number(fileRecord.size || 0),
        extension: String(fileRecord.extension || getExtension(fileRecord.name || "")),
        isText: Boolean(fileRecord.isText),
        createdAt: Number(fileRecord.createdAt || Date.now())
      };

      if (record.isText) {
        record.text = String(fileRecord.text || "");
      } else if (fileRecord.base64) {
        record.buffer = base64ToArrayBuffer(fileRecord.base64);
      } else {
        continue;
      }

      await putFile(record);
    }

    await refreshData();
    render();
    showNotice("备份已导入");
  } catch (error) {
    console.error(error);
    showNotice("导入失败，请确认备份文件格式", true);
  }
}

async function copyText(text, successMessage) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      fallbackCopy(text);
    }
    showNotice(successMessage);
  } catch (error) {
    console.error(error);
    showNotice("复制失败", true);
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

function showNotice(message, isError = false) {
  els.notice.textContent = message;
  els.notice.classList.toggle("error", isError);
  els.notice.classList.remove("hidden");
  window.clearTimeout(showNotice.timer);
  showNotice.timer = window.setTimeout(() => {
    els.notice.classList.add("hidden");
  }, 2200);
}

function searchableText(item) {
  if (item.type === "prompt") {
    const prompt = item.data;
    return [prompt.title, prompt.body, ...(prompt.tags || [])].join(" ").toLowerCase();
  }

  const file = item.data;
  return [file.name, file.type, file.extension, file.isText ? file.text : ""].join(" ").toLowerCase();
}

function getTimestamp(item) {
  return item.type === "prompt"
    ? item.data.updatedAt || item.data.createdAt || 0
    : item.data.createdAt || 0;
}

function parseTags(value) {
  return value
    .split(/[,\uFF0C]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function compactText(text, maxLength) {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength)}\n...`;
}

function fileSummary(file) {
  return `文件名：${file.name}\n类型：${file.type || "application/octet-stream"}\n大小：${formatBytes(file.size)}\n保存时间：${formatDate(file.createdAt)}`;
}

function isTextFile(file) {
  const extension = getExtension(file.name);
  return file.type.startsWith("text/") || textExtensions.has(extension);
}

function getExtension(name = "") {
  const match = /\.([^.]+)$/.exec(name.toLowerCase());
  return match ? match[1] : "";
}

function guessMimeType(name) {
  const extension = getExtension(name);
  if (extension === "pdf") {
    return "application/pdf";
  }
  if (extension === "doc") {
    return "application/msword";
  }
  if (extension === "docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (textExtensions.has(extension)) {
    return "text/plain";
  }
  return "application/octet-stream";
}

function formatBytes(bytes = 0) {
  if (!bytes) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatDate(timestamp) {
  if (!timestamp) {
    return "未知时间";
  }
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(timestamp));
}

function createId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function storageGet(keys) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(keys, (result) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(error);
        return;
      }
      resolve(result);
    });
  });
}

function storageSet(values) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(values, () => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILE_STORE)) {
        const store = db.createObjectStore(FILE_STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
        store.createIndex("name", "name");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(mode, callback) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FILE_STORE, mode);
    const store = tx.objectStore(FILE_STORE);
    const result = callback(store);
    tx.oncomplete = () => {
      db.close();
      resolve(result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function getAllFiles() {
  return withStore("readonly", (store) => {
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  });
}

async function putFile(file) {
  return withStore("readwrite", (store) => store.put(file));
}

async function removeFile(id) {
  return withStore("readwrite", (store) => store.delete(id));
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

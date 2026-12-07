import { getBrowserManifest, predictImage } from "/onnx_inference.js";
import {
  COIN_GROUPS,
  buildFieldInsights,
  evaluateMaterialMatch,
  findMaterialByName,
  getEverydayComparison,
  getMaterialsForSector,
} from "/catalog.js";

const els = {
  deviceBadge: document.getElementById("device-badge"),
  modelSelect: document.getElementById("model-select"),
  engineFullName: document.getElementById("engine-full-name"),
  engineDesc: document.getElementById("engine-desc"),
  reloadBtn: document.getElementById("reload-models-btn"),
  howToBtn: document.getElementById("how-to-btn"),
  howToDialog: document.getElementById("how-to-dialog"),
  contactBtn: document.getElementById("contact-btn"),
  contactDialog: document.getElementById("contact-dialog"),
  contactForm: document.getElementById("contact-form"),
  contactSubject: document.getElementById("contact-subject"),
  contactMessage: document.getElementById("contact-message"),
  copyEmailBtn: document.getElementById("copy-email-btn"),
  contactStatus: document.getElementById("contact-status"),
  analyzeForm: document.getElementById("analyze-form"),
  photoInput: document.getElementById("photo-input"),
  cameraInput: document.getElementById("camera-input"),
  chooseFileBtn: document.getElementById("choose-file-btn"),
  takePhotoBtn: document.getElementById("take-photo-btn"),
  samplesToggleBtn: document.getElementById("samples-toggle-btn"),
  sampleStrip: document.getElementById("sample-strip"),
  uploadQueueWrap: document.getElementById("upload-queue-wrap"),
  uploadQueueCount: document.getElementById("upload-queue-count"),
  uploadQueue: document.getElementById("upload-queue"),
  sampleCards: document.getElementById("sample-cards"),
  dropStage: document.getElementById("drop-stage"),
  canvas: document.getElementById("calib-canvas"),
  canvasEmpty: document.getElementById("canvas-empty"),
  coinSelect: document.getElementById("coin-select"),
  refMmInput: document.getElementById("ref-mm-input"),
  ppmInput: document.getElementById("ppm-input"),
  scalePill: document.getElementById("scale-pill"),
  calibHint: document.getElementById("calib-hint"),
  clearPtsBtn: document.getElementById("clear-pts-btn"),
  materialInput: document.getElementById("material-input"),
  materialDatalist: document.getElementById("material-datalist"),
  materialHelp: document.getElementById("material-help"),
  sectorSelect: document.getElementById("sector-select"),
  cropRoiCheck: document.getElementById("crop-roi-check"),
  predictBtn: document.getElementById("predict-btn"),
  progressWrap: document.getElementById("progress-wrap"),
  progressBar: document.getElementById("predict-progress"),
  progressLabel: document.getElementById("progress-label"),
  statusMsg: document.getElementById("status-msg"),
  resultsCard: document.getElementById("results-card"),
  resultsHeading: document.getElementById("results-heading"),
  tableCard: document.getElementById("table-card"),
  downloadCsvBtn: document.getElementById("download-csv-btn"),
  uscsLabel: document.getElementById("uscs-label"),
  uscsNote: document.getElementById("uscs-note"),
  everydaySize: document.getElementById("everyday-size"),
  materialCheckBox: document.getElementById("material-check-box"),
  materialCheckTitle: document.getElementById("material-check-title"),
  materialCheckBadge: document.getElementById("material-check-badge"),
  materialCheckNote: document.getElementById("material-check-note"),
  kpiD10: document.getElementById("kpi-d10"),
  kpiD50: document.getElementById("kpi-d50"),
  kpiD60: document.getElementById("kpi-d60"),
  kpiCu: document.getElementById("kpi-cu"),
  compBar: document.getElementById("comp-bar"),
  compLegend: document.getElementById("comp-legend"),
  psdSvg: document.getElementById("psd-svg"),
  insightsSectorLabel: document.getElementById("insights-sector-label"),
  insightsList: document.getElementById("insights-list"),
  sieveTbody: document.getElementById("sieve-tbody"),
};

const state = {
  mode: "browser",
  modelsMeta: new Map(),
  calibById: new Map(),
  uploadedFiles: [],
  activeUploadIdx: -1,
  loadedImage: null,
  imageB64: null,
  sampleFile: null,
  sampleLabel: "soil_photo",
  points: [],
  lastResult: null,
};

function fractionLabel(d) {
  if (d <= 0.063) return "Fines (Clay / Silt)";
  if (d <= 2.0) return "Sand";
  if (d <= 63.0) return "Gravel";
  return "Cobble";
}

function shortEngineLabel(m) {
  if (m.short_name) return m.short_name;
  const raw = String(m.name || m.id || "");
  return raw.length > 28 ? `${raw.slice(0, 26)}…` : raw;
}

const SECTOR_PLACEHOLDERS = {
  all: "Type e.g. sulphur, concrete sand, clay, ore…",
  agriculture: "Type e.g. sulphur, urea, NPK, sandy loam…",
  civil: "Type e.g. concrete sand, pea gravel, ballast…",
  environmental: "Type e.g. liner clay, filter sand, silt…",
  industrial: "Type e.g. silica sand, ceramic clay, ore…",
};

function populateCoinDropdown() {
  els.coinSelect.innerHTML = "";
  state.calibById.clear();
  for (const group of COIN_GROUPS) {
    const og = document.createElement("optgroup");
    og.label = group.label;
    for (const item of group.items) {
      state.calibById.set(item.id, item);
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.label;
      og.appendChild(opt);
    }
    els.coinSelect.appendChild(og);
  }
  els.coinSelect.value = "gbp_1";
}

function populateMaterialDatalist(sector = "all") {
  const list = getMaterialsForSector(sector);
  els.materialDatalist.innerHTML = "";
  for (const m of list) {
    const opt = document.createElement("option");
    opt.value = m.name;
    opt.label = `${m.category} · typical d50 ${m.typicalD50[0]}–${m.typicalD50[1]} mm`;
    els.materialDatalist.appendChild(opt);
  }
  els.materialInput.placeholder = SECTOR_PLACEHOLDERS[sector] || SECTOR_PLACEHOLDERS.all;
  const label = sector === "all"
    ? `all ${list.length} materials`
    : `${list.length} ${els.sectorSelect.options[els.sectorSelect.selectedIndex]?.textContent || ""} materials`;
  els.materialHelp.textContent = `Showing ${label}. Used for range check & CSV export.`;
}

function applyCoinPreset(coinId) {
  const item = state.calibById.get(coinId);
  if (!item) return;
  els.refMmInput.value = String(item.mm);
  recomputeCalibration();
}

function updateScalePill() {
  const val = parseFloat(els.ppmInput.value);
  els.scalePill.textContent = Number.isFinite(val) ? `${val.toFixed(2)} px/mm` : "— px/mm";
}

function updateEngineDescription() {
  const meta = state.modelsMeta.get(els.modelSelect.value);
  if (!meta) {
    els.engineFullName.textContent = "";
    els.engineDesc.textContent = "";
    return;
  }
  const sizeTag = meta.size_mb ? ` (${meta.size_mb} MB)` : "";
  els.engineFullName.textContent = `${meta.name}${sizeTag}:`;
  els.engineDesc.textContent = meta.description || "";
}

function drawCanvas() {
  const ctx = els.canvas.getContext("2d");
  const im = state.loadedImage;
  if (!im) {
    ctx.clearRect(0, 0, els.canvas.width, els.canvas.height);
    els.canvasEmpty.hidden = false;
    els.dropStage.classList.add("is-empty");
    return;
  }
  els.canvasEmpty.hidden = true;
  els.dropStage.classList.remove("is-empty");
  els.canvas.width = im.width;
  els.canvas.height = im.height;
  ctx.drawImage(im, 0, 0);

  const pts = state.points;
  const r = Math.max(6, Math.min(im.width, im.height) * 0.013);
  if (pts.length === 2) {
    ctx.strokeStyle = "#f5b841";
    ctx.lineWidth = Math.max(3, r * 0.45);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.stroke();
  }
  for (let i = 0; i < pts.length; i += 1) {
    ctx.fillStyle = "#102925";
    ctx.strokeStyle = "#5ad2ba";
    ctx.lineWidth = Math.max(2, r * 0.35);
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function recomputeCalibration() {
  if (state.points.length < 2) return;
  const dx = state.points[1].x - state.points[0].x;
  const dy = state.points[1].y - state.points[0].y;
  const pxDist = Math.hypot(dx, dy);
  const refMm = parseFloat(els.refMmInput.value);
  if (pxDist > 4 && Number.isFinite(refMm) && refMm > 0) {
    const ppm = pxDist / refMm;
    els.ppmInput.value = ppm.toFixed(2);
    updateScalePill();
    els.calibHint.textContent = `Calibrated: ${pxDist.toFixed(1)} px ÷ ${refMm} mm = ${ppm.toFixed(2)} px/mm.`;
  }
}

async function loadImageFromUrl(url, label, defaultPpm, sampleFile = null) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error(`Could not load image: ${label}`));
    img.src = url;
  });

  const maxSide = 1600;
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (Math.max(w, h) > maxSide) {
    const k = maxSide / Math.max(w, h);
    w = Math.round(w * k);
    h = Math.round(h * k);
  }
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  off.getContext("2d").drawImage(img, 0, 0, w, h);

  const scaledImg = new Image();
  const dataUrl = off.toDataURL("image/jpeg", 0.92);
  await new Promise((resolve) => {
    scaledImg.onload = resolve;
    scaledImg.src = dataUrl;
  });

  state.loadedImage = scaledImg;
  state.sampleFile = sampleFile;
  state.imageB64 = sampleFile && state.mode === "local" ? null : dataUrl;
  state.sampleLabel = label;
  state.points = [];
  if (defaultPpm) {
    els.ppmInput.value = Number(defaultPpm).toFixed(2);
    updateScalePill();
  }
  els.predictBtn.disabled = false;
  els.calibHint.textContent = sampleFile
    ? `Loaded ${label} (${Number(defaultPpm || 6).toFixed(2)} px/mm pre-calibrated). Press Analyse Grain Size or tap 2 points to recalibrate.`
    : `Photo loaded (${w}×${h} px). Tap 2 points on a ruler, measuring tape, coin, or known flat item to set px/mm.`;
  els.statusMsg.textContent = `Loaded "${label}". Ready to analyse.`;
  drawCanvas();
}

function renderUploadQueue() {
  const files = state.uploadedFiles;
  if (files.length <= 1) {
    els.uploadQueueWrap.hidden = true;
    els.uploadQueue.innerHTML = "";
    return;
  }
  els.uploadQueueWrap.hidden = false;
  els.uploadQueueCount.textContent = String(files.length);
  els.uploadQueue.innerHTML = "";

  files.forEach((file, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn btn-chip queue-chip${idx === state.activeUploadIdx ? " is-active" : ""}`;
    btn.textContent = `${idx + 1}. ${file.name.length > 22 ? `${file.name.slice(0, 20)}…` : file.name}`;
    btn.addEventListener("click", async () => {
      state.activeUploadIdx = idx;
      renderUploadQueue();
      await loadImageFile(file, false);
    });
    els.uploadQueue.appendChild(btn);
  });
}

async function loadImageFile(file, clearQueue = true) {
  if (!file || (file.type && !file.type.startsWith("image/"))) {
    els.statusMsg.textContent = "Please choose an image file (JPG, PNG, WebP, HEIC).";
    return;
  }
  for (const card of els.sampleCards.querySelectorAll(".sample-card")) {
    card.classList.remove("is-active");
  }
  if (clearQueue) {
    state.uploadedFiles = [file];
    state.activeUploadIdx = 0;
    renderUploadQueue();
  }
  const url = URL.createObjectURL(file);
  try {
    await loadImageFromUrl(url, file.name || "uploaded_photo", null, null);
  } catch (err) {
    els.statusMsg.textContent = `Error loading photo: ${err.message}`;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function handleSelectedFiles(fileList) {
  const images = Array.from(fileList || []).filter((f) => !f.type || f.type.startsWith("image/"));
  if (!images.length) {
    els.statusMsg.textContent = "Please select one or more image files.";
    return;
  }
  state.uploadedFiles = images;
  state.activeUploadIdx = 0;
  renderUploadQueue();
  await loadImageFile(images[0], false);
}

function renderPsdChart(diameters, passing, d50) {
  const svg = els.psdSvg;
  const W = 640;
  const H = 340;
  const padL = 52;
  const padR = 20;
  const padT = 22;
  const padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const minLog = Math.log10(0.002);
  const maxLog = Math.log10(200);
  const xOf = (d) => padL + ((Math.log10(d) - minLog) / (maxLog - minLog)) * plotW;
  const yOf = (p) => padT + (1.0 - p / 100.0) * plotH;

  const bands = [
    [0.002, 0.063, "rgba(70,130,180,0.14)", "Fines"],
    [0.063, 2.0, "rgba(230,165,65,0.14)", "Sand"],
    [2.0, 63.0, "rgba(160,115,85,0.14)", "Gravel"],
    [63.0, 200.0, "rgba(125,135,145,0.14)", "Cobble"],
  ];

  let out = "";
  for (const [d0, d1, fill, lbl] of bands) {
    const x0 = xOf(d0);
    const x1 = xOf(d1);
    out += `<rect x="${x0.toFixed(1)}" y="${padT}" width="${(x1 - x0).toFixed(1)}" height="${plotH}" fill="${fill}"/>`;
    out += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${padT + 14}" text-anchor="middle" font-size="11" fill="currentColor" opacity="0.72">${lbl}</text>`;
  }

  for (let p = 0; p <= 100; p += 20) {
    const y = yOf(p).toFixed(1);
    out += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" opacity="0.16" stroke-dasharray="3 3"/>`;
    out += `<text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity="0.75">${p}%</text>`;
  }

  for (const d of [0.002, 0.01, 0.063, 0.2, 0.63, 2, 6.3, 20, 63, 200]) {
    const x = xOf(d).toFixed(1);
    out += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${H - padB}" stroke="currentColor" opacity="0.14" stroke-dasharray="3 3"/>`;
    out += `<text x="${x}" y="${H - padB + 18}" text-anchor="middle" font-size="10.5" fill="currentColor" opacity="0.78">${d}</text>`;
  }
  out += `<text x="${(padL + W - padR) / 2}" y="${H - 8}" text-anchor="middle" font-size="11.5" fill="currentColor" opacity="0.85">Grain Diameter (mm, log scale)</text>`;

  const ptsAttr = diameters.map((d, i) => `${xOf(d).toFixed(1)},${yOf(passing[i]).toFixed(1)}`).join(" ");
  out += `<polyline fill="none" stroke="var(--brand)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${ptsAttr}"/>`;
  for (let i = 0; i < diameters.length; i += 1) {
    out += `<circle cx="${xOf(diameters[i]).toFixed(1)}" cy="${yOf(passing[i]).toFixed(1)}" r="4.2" fill="#f5b841" stroke="var(--surface)" stroke-width="1.5"/>`;
  }

  const xd50 = xOf(d50).toFixed(1);
  const yd50 = yOf(50).toFixed(1);
  out += `<line x1="${xd50}" y1="${yd50}" x2="${xd50}" y2="${H - padB}" stroke="#f5b841" stroke-width="1.6" stroke-dasharray="4 3"/>`;
  out += `<text x="${Math.min(W - 92, Number(xd50) + 6).toFixed(1)}" y="${Number(yd50) - 8}" font-size="11.5" font-weight="700" fill="currentColor">d50=${d50.toFixed(2)}mm</text>`;
  svg.innerHTML = out;
}

function renderContextualInsights() {
  const res = state.lastResult;
  if (!res) return;
  const s = res.summary;
  const material = findMaterialByName(els.materialInput.value);
  const match = evaluateMaterialMatch(s, material);

  if (match) {
    els.materialCheckBox.hidden = false;
    els.materialCheckTitle.textContent = match.title;
    els.materialCheckBadge.textContent = match.status;
    els.materialCheckBadge.dataset.tone = match.tone;
    els.materialCheckNote.textContent = match.note;
  } else {
    els.materialCheckBox.hidden = true;
  }

  const sector = els.sectorSelect.value || "all";
  const selectedText = els.sectorSelect.options[els.sectorSelect.selectedIndex]?.textContent || "";
  els.insightsSectorLabel.textContent = selectedText;

  const insights = buildFieldInsights(s, sector, material);
  els.insightsList.innerHTML = "";
  for (const item of insights) {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = `${item.tag}: `;
    li.appendChild(strong);
    li.appendChild(document.createTextNode(item.text));
    els.insightsList.appendChild(li);
  }
}

function renderResult(res) {
  state.lastResult = res;
  const s = res.summary;
  els.resultsCard.hidden = false;
  els.tableCard.hidden = false;

  els.uscsLabel.textContent = s.uscs_label;
  els.uscsNote.textContent = `${s.uscs_note} · ${res.model_name} (${res.elapsed_ms} ms)`;
  els.everydaySize.textContent = getEverydayComparison(s.d50_mm);
  els.kpiD10.textContent = `${s.d10_mm.toFixed(3)} mm`;
  els.kpiD50.textContent = `${s.d50_mm.toFixed(2)} mm`;
  els.kpiD60.textContent = `${s.d60_mm.toFixed(2)} mm`;
  els.kpiCu.textContent = s.cu !== null ? `${s.cu.toFixed(1)}` : "—";

  const fracs = [
    ["Fines", s.fines_pct, "#3b82f6"],
    ["Sand", s.sand_pct, "#eab308"],
    ["Gravel", s.gravel_pct, "#b45309"],
    ["Cobble", s.cobble_pct, "#64748b"],
  ];
  els.compBar.innerHTML = fracs
    .map(([name, pct, color]) => `<div style="width:${pct}%;background:${color}" title="${name}: ${pct}%"></div>`)
    .join("");
  els.compLegend.innerHTML = fracs
    .map(([name, pct, color]) => `<span><strong style="color:${color}">■</strong> ${name} ${pct.toFixed(1)}%</span>`)
    .join("");

  renderPsdChart(res.diameters_mm, res.passing_pct, s.d50_mm);
  renderContextualInsights();

  els.sieveTbody.innerHTML = res.sieve_labels
    .map(
      (lbl, i) => `
      <tr>
        <th scope="row">${lbl} mm</th>
        <td>${res.passing_pct[i].toFixed(2)}%</td>
        <td>${fractionLabel(res.diameters_mm[i])}</td>
      </tr>
    `
    )
    .join("");

  if (window.matchMedia("(max-width: 900px)").matches) {
    els.resultsCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function detectBackendMode() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1100);
  try {
    const resp = await fetch("/api/health", { signal: ctrl.signal, cache: "no-store" });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.ok) {
        state.mode = "local";
        return data;
      }
    }
  } catch {
    // Expected on static hosting (Cloudflare Pages).
  } finally {
    clearTimeout(timer);
  }
  state.mode = "browser";
  return null;
}

async function loadModels() {
  state.modelsMeta.clear();
  els.modelSelect.innerHTML = "";

  if (state.mode === "local") {
    const r = await fetch("/api/models");
    const data = await r.json();
    els.deviceBadge.textContent = `local server (${data.device})`;
    els.reloadBtn.hidden = false;
    for (const m of data.models) {
      state.modelsMeta.set(m.id, m);
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.available ? shortEngineLabel(m) : `${shortEngineLabel(m)} (missing)`;
      opt.disabled = !m.available;
      if (m.id === data.default_model) opt.selected = true;
      els.modelSelect.appendChild(opt);
    }
  } else {
    const data = await getBrowserManifest();
    els.deviceBadge.textContent = "on-device AI ready";
    els.reloadBtn.hidden = true;
    for (const m of data.models || []) {
      state.modelsMeta.set(m.id, m);
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = shortEngineLabel(m);
      if (m.id === data.default_model) opt.selected = true;
      els.modelSelect.appendChild(opt);
    }
  }
  updateEngineDescription();
}

async function loadSamples() {
  let samples = [];
  if (state.mode === "local") {
    const r = await fetch("/api/samples");
    const data = await r.json();
    samples = data.samples || [];
  } else {
    const r = await fetch("/samples/manifest.json", { cache: "no-cache" });
    const data = await r.json();
    samples = data.samples || [];
  }

  els.sampleCards.innerHTML = "";
  for (const s of samples) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sample-card";
    btn.dataset.file = s.file;
    btn.innerHTML = `
      <img src="${s.url}" alt="${s.label}" loading="lazy">
      <span class="sample-title">${s.label}</span>
    `;
    btn.addEventListener("click", async () => {
      for (const el of els.sampleCards.querySelectorAll(".sample-card")) {
        el.classList.remove("is-active");
      }
      btn.classList.add("is-active");
      state.uploadedFiles = [];
      state.activeUploadIdx = -1;
      renderUploadQueue();
      await loadImageFromUrl(s.url, s.label, s.ppm, s.file);
    });
    els.sampleCards.appendChild(btn);
  }
}

function attachDialogLightDismiss(dlg) {
  if (!dlg || "closedBy" in HTMLDialogElement.prototype) return;
  const outside = (e) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dlg.addEventListener("pointerdown", (e) => {
    pressedOutside = outside(e);
  });
  dlg.addEventListener("pointerup", (e) => {
    if (pressedOutside && outside(e)) dlg.close();
    pressedOutside = false;
  });
}

function setupDialogs() {
  if (els.howToDialog && els.howToBtn) {
    els.howToBtn.addEventListener("click", () => els.howToDialog.showModal());
    attachDialogLightDismiss(els.howToDialog);
  }
  if (els.contactDialog && els.contactBtn) {
    els.contactBtn.addEventListener("click", () => {
      els.contactStatus.textContent = "";
      els.contactDialog.showModal();
    });
    attachDialogLightDismiss(els.contactDialog);
  }
  if (els.copyEmailBtn) {
    els.copyEmailBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("dftopcat@gmail.com");
        els.contactStatus.textContent = "Copied dftopcat@gmail.com to clipboard.";
      } catch {
        els.contactStatus.textContent = "Email address: dftopcat@gmail.com";
      }
    });
  }
  if (els.contactForm) {
    els.contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = encodeURIComponent((els.contactSubject.value || "SoilSize Analyser").trim());
      const body = encodeURIComponent((els.contactMessage.value || "").trim());
      window.location.href = `mailto:dftopcat@gmail.com?subject=${subject}&body=${body}`;
      els.contactStatus.textContent = "Opening your email app addressed to dftopcat@gmail.com…";
    });
  }
}

els.modelSelect.addEventListener("change", updateEngineDescription);

// Explicit button clicks trigger hidden native file/camera inputs reliably on iOS, Android, and Desktop
els.chooseFileBtn.addEventListener("click", () => {
  els.photoInput.click();
});

els.takePhotoBtn.addEventListener("click", () => {
  els.cameraInput.click();
});

els.samplesToggleBtn.addEventListener("click", () => {
  const isHidden = els.sampleStrip.hidden;
  els.sampleStrip.hidden = !isHidden;
  els.samplesToggleBtn.setAttribute("aria-expanded", String(isHidden));
});

els.photoInput.addEventListener("change", async (e) => {
  await handleSelectedFiles(e.target.files);
  e.target.value = "";
});

els.cameraInput.addEventListener("change", async (e) => {
  await handleSelectedFiles(e.target.files);
  e.target.value = "";
});

// Tapping or pressing Enter on an empty canvas stage opens the file picker
els.dropStage.addEventListener("click", () => {
  if (!state.loadedImage) {
    els.photoInput.click();
  }
});

els.dropStage.addEventListener("keydown", (e) => {
  if (!state.loadedImage && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    els.photoInput.click();
  }
});

els.dropStage.addEventListener("dragover", (e) => {
  e.preventDefault();
  els.dropStage.classList.add("is-dragover");
});

els.dropStage.addEventListener("dragleave", () => {
  els.dropStage.classList.remove("is-dragover");
});

els.dropStage.addEventListener("drop", async (e) => {
  e.preventDefault();
  els.dropStage.classList.remove("is-dragover");
  if (e.dataTransfer?.files?.length) {
    await handleSelectedFiles(e.dataTransfer.files);
  }
});

window.addEventListener("paste", async (e) => {
  const item = Array.from(e.clipboardData?.items || []).find((it) => it.type.startsWith("image/"));
  if (!item) return;
  const file = item.getAsFile();
  if (file) await loadImageFile(file, true);
});

els.canvas.addEventListener("pointerdown", (e) => {
  if (!state.loadedImage) return;
  const rect = els.canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * els.canvas.width;
  const y = ((e.clientY - rect.top) / rect.height) * els.canvas.height;
  if (state.points.length >= 2) {
    state.points = [{ x, y }];
  } else {
    state.points.push({ x, y });
  }
  drawCanvas();
  recomputeCalibration();
});

els.coinSelect.addEventListener("change", () => {
  applyCoinPreset(els.coinSelect.value);
});

els.refMmInput.addEventListener("input", () => {
  recomputeCalibration();
});

els.ppmInput.addEventListener("input", () => {
  els.ppmInput.setCustomValidity("");
  updateScalePill();
});

els.materialInput.addEventListener("input", renderContextualInsights);
els.sectorSelect.addEventListener("change", () => {
  const sector = els.sectorSelect.value || "all";
  populateMaterialDatalist(sector);
  // Clear current material if it doesn't belong to the newly chosen sector
  const current = findMaterialByName(els.materialInput.value);
  if (current && sector !== "all" && !current.sectors.includes(sector)) {
    els.materialInput.value = "";
  }
  renderContextualInsights();
});

els.clearPtsBtn.addEventListener("click", () => {
  state.points = [];
  drawCanvas();
  els.calibHint.textContent = "Cleared calibration points. Tap two edges on a ruler, tape, coin, or known flat item.";
});

els.reloadBtn.addEventListener("click", async () => {
  if (state.mode !== "local") return;
  await fetch("/api/reload", { method: "POST" });
  await loadModels();
  els.statusMsg.textContent = "Reloaded local models.json presets.";
});

els.analyzeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!state.loadedImage) {
    els.statusMsg.textContent = "Choose a photo or pick a sample soil first.";
    return;
  }
  const ppm = parseFloat(els.ppmInput.value);
  if (!Number.isFinite(ppm) || ppm <= 0) {
    els.ppmInput.setCustomValidity("Enter a positive image scale (px/mm).");
    els.ppmInput.reportValidity();
    return;
  }
  els.ppmInput.setCustomValidity("");

  els.predictBtn.disabled = true;
  els.progressWrap.hidden = false;
  els.progressBar.removeAttribute("value");
  els.progressLabel.textContent = "Running multi-scale grain-size analysis…";
  els.statusMsg.textContent = "Analysing photo…";

  try {
    let data;
    if (state.mode === "local") {
      const payload = {
        ppm,
        model_id: els.modelSelect.value,
        crop_roi: els.cropRoiCheck.checked,
      };
      if (state.sampleFile) payload.sample_file = state.sampleFile;
      else payload.image_b64 = state.imageB64;

      const resp = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Prediction failed");
    } else {
      data = await predictImage(state.loadedImage, {
        modelId: els.modelSelect.value,
        ppm,
        cropRoi: els.cropRoiCheck.checked,
        onProgress: ({ pct, text }) => {
          if (typeof pct === "number") els.progressBar.value = pct;
          if (text) els.progressLabel.textContent = text;
        },
      });
    }

    renderResult(data);
    els.statusMsg.textContent = `Done: d50 = ${data.summary.d50_mm.toFixed(2)} mm (${data.summary.uscs_label}) in ${data.elapsed_ms} ms.`;
  } catch (err) {
    els.statusMsg.textContent = `Error: ${err.message}`;
  } finally {
    els.progressWrap.hidden = true;
    els.predictBtn.disabled = false;
  }
});

els.downloadCsvBtn.addEventListener("click", () => {
  const res = state.lastResult;
  if (!res) return;
  const materialTag = (els.materialInput.value || "").trim().replaceAll(",", ";");
  const header = ["sample_id", "material_type", "scale_px_per_mm", "d50_mm", ...res.sieve_labels].join(",");
  const row = [
    state.sampleLabel.replaceAll(",", "_"),
    materialTag,
    Number(res.input_ppm || els.ppmInput.value || 0).toFixed(2),
    res.summary.d50_mm.toFixed(4),
    ...res.passing_pct.map((v) => v.toFixed(4)),
  ].join(",");
  const blob = new Blob([`${header}\n${row}\n`], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${state.sampleLabel.replaceAll(/\s+/g, "_")}_psd.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

populateCoinDropdown();
populateMaterialDatalist(els.sectorSelect.value || "all");
setupDialogs();
drawCanvas();
await detectBackendMode();
await Promise.all([loadModels(), loadSamples()]);
updateScalePill();

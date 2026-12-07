/**
 * Client-side ONNX Runtime Web inference engine for SoilSize.
 * Supports single-file and chunked multi-part .onnx models with Cache API persistence.
 */

const ORT_BASE = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
const MODEL_CACHE = "soilsize-models-v1";
const DIAMETERS = [0.002, 0.0063, 0.02, 0.063, 0.2, 0.63, 2.0, 6.3, 20.0, 63.0, 200.0];
const SIEVE_LABELS = ["0.002", "0.0063", "0.02", "0.063", "0.2", "0.63", "2", "6.3", "20", "63", "200"];

let ortPromise = null;
let manifestCache = null;
let activeSession = null; // { modelId, session, spec }

async function getOrt() {
  if (!ortPromise) {
    ortPromise = import(`${ORT_BASE}ort.min.mjs`).then((mod) => {
      const ort = mod.default || mod;
      ort.env.wasm.wasmPaths = ORT_BASE;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.simd = true;
      return ort;
    });
  }
  return ortPromise;
}

export async function getBrowserManifest() {
  if (!manifestCache) {
    const resp = await fetch("/models/manifest.json", { cache: "no-cache" });
    if (!resp.ok) throw new Error(`Failed to load model manifest (${resp.status})`);
    manifestCache = await resp.json();
  }
  return manifestCache;
}

async function fetchPartCached(url, expectedBytes, onBytes) {
  let cache = null;
  try {
    if ("caches" in globalThis) {
      cache = await caches.open(MODEL_CACHE);
      const hit = await cache.match(url);
      if (hit && hit.ok) {
        const buf = new Uint8Array(await hit.arrayBuffer());
        onBytes(buf.byteLength, true);
        return buf;
      }
    }
  } catch {
    cache = null;
  }

  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Failed to download ${url} (${resp.status})`);

  if (!resp.body || typeof resp.body.getReader !== "function") {
    const ab = await resp.arrayBuffer();
    const out = new Uint8Array(ab);
    onBytes(out.byteLength, false);
    if (cache) {
      cache.put(url, new Response(out, { headers: { "Content-Type": "application/octet-stream" } })).catch(() => {});
    }
    return out;
  }

  const totalHint = Number(resp.headers.get("Content-Length")) || expectedBytes || 0;
  const reader = resp.body.getReader();
  const chunks = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    onBytes(value.byteLength, false, totalHint);
  }

  const joined = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    joined.set(c, offset);
    offset += c.byteLength;
  }

  if (cache) {
    try {
      await cache.put(
        url,
        new Response(joined, { headers: { "Content-Type": "application/octet-stream" } })
      );
    } catch {
      // Cache quota exceeded on device; continue without caching.
    }
  }
  return joined;
}

async function ensureSession(modelId, onProgress) {
  const manifest = await getBrowserManifest();
  const models = manifest.models || [];
  const spec = models.find((m) => m.id === modelId) || models.find((m) => m.id === manifest.default_model) || models[0];
  if (!spec) throw new Error("No browser models available in /models/manifest.json");

  if (activeSession && activeSession.modelId === spec.id) {
    return activeSession;
  }

  if (activeSession && typeof activeSession.session.release === "function") {
    try {
      await activeSession.session.release();
    } catch {
      // Ignore release errors across backends.
    }
    activeSession = null;
  }

  const parts = spec.parts || [];
  const totalBytes = parts.reduce((acc, p) => acc + (p.bytes || 0), 0);
  let loadedBytes = 0;

  onProgress?.({ stage: "download", pct: 2, text: `Preparing ${spec.name}…` });
  const buffers = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const buf = await fetchPartCached(part.url, part.bytes, (delta, fromCache) => {
      loadedBytes += delta;
      const pct = totalBytes > 0 ? Math.min(92, Math.round((loadedBytes / totalBytes) * 92)) : 50;
      const mbDone = (loadedBytes / (1024 * 1024)).toFixed(1);
      const mbTot = (totalBytes / (1024 * 1024)).toFixed(1);
      onProgress?.({
        stage: fromCache ? "cache" : "download",
        pct,
        text: fromCache
          ? `Loading cached engine (${pct}%)…`
          : `Downloading engine ${mbDone} / ${mbTot} MB (${pct}%)…`,
      });
    });
    buffers.push(buf);
  }

  const joined = new Uint8Array(buffers.reduce((acc, b) => acc + b.byteLength, 0));
  let offset = 0;
  for (const b of buffers) {
    joined.set(b, offset);
    offset += b.byteLength;
  }

  onProgress?.({ stage: "init", pct: 95, text: "Initialising WebAssembly neural engine…" });
  const ort = await getOrt();
  const session = await ort.InferenceSession.create(joined, {
    executionProviders: ["wasm"],
  });

  activeSession = { modelId: spec.id, session, spec, ort };
  return activeSession;
}

function projectCurve(raw) {
  const out = new Float64Array(raw.length);
  let prev = 0.0;
  for (let i = 0; i < raw.length; i += 1) {
    const v = Math.max(0.0, Math.min(100.0, Number(raw[i]) || 0.0));
    prev = Math.max(prev, v);
    out[i] = prev;
  }
  out[out.length - 1] = 100.0;
  return Array.from(out);
}

function interpDiameter(curve, targetPct) {
  if (curve[0] >= targetPct) return DIAMETERS[0];
  if (curve[curve.length - 1] <= targetPct) return DIAMETERS[DIAMETERS.length - 1];
  for (let i = 1; i < curve.length; i += 1) {
    if (curve[i] >= targetPct) {
      const y0 = curve[i - 1];
      const y1 = curve[i];
      const d0 = Math.log10(DIAMETERS[i - 1]);
      const d1 = Math.log10(DIAMETERS[i]);
      const t = y1 > y0 ? (targetPct - y0) / (y1 - y0) : 0.0;
      return 10 ** (d0 + t * (d1 - d0));
    }
  }
  return DIAMETERS[DIAMETERS.length - 1];
}

function classifyUscs(curve, cu, cc) {
  const fines = curve[3]; // 0.063 mm
  const sandCum = curve[6]; // 2 mm
  const sand = Math.max(0, sandCum - fines);
  const gravel = Math.max(0, curve[9] - sandCum); // 63 mm - 2 mm
  const cobble = Math.max(0, 100.0 - curve[9]);

  if (cobble >= 25.0) {
    return ["Cobble / Boulder-Rich Coarse Soil", `${cobble.toFixed(0)}% cobbles (>63 mm)`];
  }
  if (fines >= 50.0) {
    return ["Fine-Grained Soil (Silt / Clay)", `${fines.toFixed(0)}% fines (<0.063 mm)`];
  }

  const isGravel = gravel >= sand;
  const prefix = isGravel ? "G" : "S";
  const noun = isGravel ? "Gravel" : "Sand";

  if (fines < 5.0) {
    const wellGraded =
      cu !== null &&
      cc !== null &&
      cc >= 1.0 &&
      cc <= 3.0 &&
      ((isGravel && cu >= 4.0) || (!isGravel && cu >= 6.0));
    const code = `${prefix}${wellGraded ? "W" : "P"}`;
    return [`${code} — ${wellGraded ? "Well" : "Poorly"}-Graded ${noun}`, "Clean coarse soil (<5% fines)"];
  }
  if (fines <= 12.0) {
    return [`${prefix}W-${prefix}M / ${prefix}P-${prefix}M`, `${noun} with slight fines (${fines.toFixed(0)}%)`];
  }
  return [`${prefix}M / ${prefix}C`, `${fines >= 20 ? "Silty/Clayey" : "Fines-bearing"} ${noun} (${fines.toFixed(0)}% fines)`];
}

function makeWorkingCanvas(img, inputPpm, targetPpm, cropRoi) {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const scale = targetPpm / inputPpm;
  const maxDim = 2400;
  let rw = Math.max(32, Math.round(srcW * scale));
  let rh = Math.max(32, Math.round(srcH * scale));
  if (Math.max(rw, rh) > maxDim) {
    const cap = maxDim / Math.max(rw, rh);
    rw = Math.round(rw * cap);
    rh = Math.round(rh * cap);
  }

  const full = document.createElement("canvas");
  full.width = rw;
  full.height = rh;
  full.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0, rw, rh);

  if (!cropRoi || rw < 300 || rh < 300) {
    return full;
  }
  const dx = Math.round(0.1 * rw);
  const dy = Math.round(0.1 * rh);
  const cw = rw - 2 * dx;
  const ch = rh - 2 * dy;
  const cropped = document.createElement("canvas");
  cropped.width = cw;
  cropped.height = ch;
  cropped.getContext("2d", { willReadFrequently: true }).drawImage(full, dx, dy, cw, ch, 0, 0, cw, ch);
  return cropped;
}

function buildSlotTensorData(workCanvas, targetPpm, viewsMm, inputSize, slot) {
  let srcCanvas = workCanvas;
  let w = srcCanvas.width;
  let h = srcCanvas.height;
  const maxViewSide = Math.max(16, Math.round(Math.max(...viewsMm) * targetPpm));
  if (maxViewSide > w || maxViewSide > h) {
    const up = Math.max(maxViewSide / w, maxViewSide / h);
    const nw = Math.max(maxViewSide, Math.round(w * up));
    const nh = Math.max(maxViewSide, Math.round(h * up));
    const resized = document.createElement("canvas");
    resized.width = nw;
    resized.height = nh;
    resized.getContext("2d").drawImage(srcCanvas, 0, 0, nw, nh);
    srcCanvas = resized;
    w = nw;
    h = nh;
  }

  const cropCanvas = document.createElement("canvas");
  cropCanvas.width = inputSize;
  cropCanvas.height = inputSize;
  const ctx = cropCanvas.getContext("2d", { willReadFrequently: true });

  const viewStride = 3 * inputSize * inputSize;
  const out = new Float32Array(viewsMm.length * viewStride);
  const plane = inputSize * inputSize;

  for (let vi = 0; vi < viewsMm.length; vi += 1) {
    const side = Math.max(16, Math.round(viewsMm[vi] * targetPpm));
    const gx = slot % 2;
    const gy = Math.floor(slot / 2) % 2;
    const x0 = w - side > 4 ? Math.floor((w - side) / 4) + gx * Math.max(0, Math.floor((w - side) / 2)) : Math.floor((w - side) / 2);
    const y0 = h - side > 4 ? Math.floor((h - side) / 4) + gy * Math.max(0, Math.floor((h - side) / 2)) : Math.floor((h - side) / 2);

    ctx.save();
    ctx.clearRect(0, 0, inputSize, inputSize);
    if (slot === 1) {
      ctx.translate(inputSize, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(srcCanvas, x0, y0, side, side, 0, 0, inputSize, inputSize);
    ctx.restore();

    const rgba = ctx.getImageData(0, 0, inputSize, inputSize).data;
    const base = vi * viewStride;
    for (let p = 0; p < plane; p += 1) {
      const idx = p * 4;
      out[base + p] = rgba[idx] / 255.0;
      out[base + plane + p] = rgba[idx + 1] / 255.0;
      out[base + 2 * plane + p] = rgba[idx + 2] / 255.0;
    }
  }
  return out;
}

export async function predictImage(imgElement, { modelId, ppm, cropRoi = true, onProgress } = {}) {
  const t0 = performance.now();
  const { session, spec, ort } = await ensureSession(modelId, onProgress);

  const viewsMm = spec.views_mm || [18.0, 36.0, 72.0, 130.0];
  const inputSize = spec.input_size || 224;
  const targetPpm = spec.ppm || 6.0;
  const nPasses = Math.max(1, spec.tta_passes || 2);

  onProgress?.({ stage: "infer", pct: 96, text: "Analysing 4 physical scales in browser…" });
  const workCanvas = makeWorkingCanvas(imgElement, Number(ppm), targetPpm, Boolean(cropRoi));
  const inputName = session.inputNames[0] || "views";

  const passCurves = [];
  for (let slot = 0; slot < nPasses; slot += 1) {
    const arr = buildSlotTensorData(workCanvas, targetPpm, viewsMm, inputSize, slot);
    const tensor = new ort.Tensor("float32", arr, [1, viewsMm.length, 3, inputSize, inputSize]);
    const results = await session.run({ [inputName]: tensor });
    const outKey = session.outputNames[0] || Object.keys(results)[0];
    passCurves.push(Array.from(results[outKey].data));
  }

  const avg = new Array(11).fill(0);
  for (const c of passCurves) {
    for (let i = 0; i < 11; i += 1) avg[i] += c[i] / passCurves.length;
  }
  const curve = projectCurve(avg);

  const d10 = interpDiameter(curve, 10.0);
  const d30 = interpDiameter(curve, 30.0);
  const d50 = interpDiameter(curve, 50.0);
  const d60 = interpDiameter(curve, 60.0);
  const cu = d10 > 0 && curve[0] < 10.0 ? d60 / d10 : null;
  const cc = cu !== null && d60 > 0 ? (d30 * d30) / (d10 * d60) : null;

  const f063 = curve[3];
  const f2 = curve[6];
  const f63 = curve[9];
  const [uscsLabel, uscsNote] = classifyUscs(curve, cu, cc);
  const elapsedMs = Math.round(performance.now() - t0);

  return {
    model_id: spec.id,
    model_name: spec.name,
    device: "browser (WebAssembly)",
    input_ppm: Number(ppm),
    crop_roi: Boolean(cropRoi),
    image_size_px: [imgElement.naturalWidth || imgElement.width, imgElement.naturalHeight || imgElement.height],
    elapsed_ms: elapsedMs,
    diameters_mm: DIAMETERS,
    sieve_labels: SIEVE_LABELS,
    passing_pct: curve.map((v) => Number(v.toFixed(2))),
    summary: {
      d10_mm: Number(d10.toFixed(4)),
      d30_mm: Number(d30.toFixed(4)),
      d50_mm: Number(d50.toFixed(4)),
      d60_mm: Number(d60.toFixed(4)),
      cu: cu !== null ? Number(cu.toFixed(2)) : null,
      cc: cc !== null ? Number(cc.toFixed(2)) : null,
      fines_pct: Number(f063.toFixed(1)),
      sand_pct: Number(Math.max(0, f2 - f063).toFixed(1)),
      gravel_pct: Number(Math.max(0, f63 - f2).toFixed(1)),
      cobble_pct: Number(Math.max(0, 100.0 - f63).toFixed(1)),
      uscs_label: uscsLabel,
      uscs_note: uscsNote,
    },
  };
}

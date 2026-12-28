#!/usr/bin/env node
/**
 * Render animasi 3D dari mode `?render=1` (Three.js `window.__bridgeRender`)
 * menjadi video MP4 H.264/AAC vertikal dengan subtitle Bahasa Indonesia tertanam.
 *
 * Prasyarat:
 *   1. Dev server berjalan di http://localhost:3000 (`npm run dev`)
 *   2. `playwright-cli` dan `ffmpeg` tersedia di PATH
 *
 * Contoh penggunaan:
 *   node scripts/render-mp4.mjs
 *   node scripts/render-mp4.mjs --step=3 --batch=8 --clean
 *   node scripts/render-mp4.mjs --step=1 --width=1080 --height=1920 --out=out/master.mp4
 *   node scripts/render-mp4.mjs --audio=path/ke/audio.m4a --srt=public/renders/jembatan-runtuh-id.srt
 *   node scripts/render-mp4.mjs --encode-only --audio=path/ke/audio.m4a
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// ---------------- CLI argument parser ----------------
const parseArgs = (argv) => {
  const opts = {
    url: "http://localhost:3000",
    width: 540,
    height: 960,
    step: 3, // 30 / 3 = 10 fps animasi unik -> dikemas ke MP4 30 fps
    batch: 8, // 8 frame per evaluasi IPC untuk menekan overhead
    quality: 0.84,
    start: 0,
    end: null,
    totalFrames: 2025,
    sourceFps: 30,
    outputFps: 30,
    session: "anim",
    out: "public/renders/jembatan-runtuh-id.mp4",
    poster: "public/renders/poster.jpg",
    srt: "public/renders/jembatan-runtuh-id.srt",
    audio: "",
    keepExistingAudio: true,
    noSub: false,
    framesDir: ".render-tmp/frames",
    encodeOnly: false,
    clean: false,
    crf: 21,
    preset: "medium",
    font: "Noto Sans",
    fontSize: 30,
    marginV: 118,
  };

  for (const arg of argv) {
    if (!arg.startsWith("--")) continue;
    const eq = arg.indexOf("=");
    const key = eq >= 0 ? arg.slice(2, eq) : arg.slice(2);
    const val = eq >= 0 ? arg.slice(eq + 1) : "true";
    switch (key) {
      case "url": opts.url = val; break;
      case "width": opts.width = Number(val); break;
      case "height": opts.height = Number(val); break;
      case "step": opts.step = Math.max(1, Number(val)); break;
      case "batch": opts.batch = Math.max(1, Number(val)); break;
      case "quality": opts.quality = Math.max(0.2, Math.min(1, Number(val))); break;
      case "start": opts.start = Math.max(0, Number(val)); break;
      case "end": opts.end = Number(val); break;
      case "total": opts.totalFrames = Math.max(1, Number(val)); break;
      case "session": opts.session = val; break;
      case "out": opts.out = val; break;
      case "poster": opts.poster = val; break;
      case "srt": opts.srt = val; break;
      case "audio": opts.audio = val; break;
      case "frames-dir": opts.framesDir = val; break;
      case "crf": opts.crf = Number(val); break;
      case "preset": opts.preset = val; break;
      case "font": opts.font = val; break;
      case "font-size": opts.fontSize = Number(val); break;
      case "margin-v": opts.marginV = Number(val); break;
      case "no-sub": opts.noSub = val !== "false"; break;
      case "encode-only": opts.encodeOnly = val !== "false"; break;
      case "clean": opts.clean = val !== "false"; break;
      case "keep-audio": opts.keepExistingAudio = val !== "false"; break;
      default:
        console.warn(`Argumen tidak dikenal diabaikan: --${key}`);
    }
  }
  return opts;
};

// ---------------- Subtitle SRT -> ASS ----------------
const srtTimeToAss = (t) => {
  const m = t.trim().match(/(\d+):(\d+):(\d+),(\d+)/);
  if (!m) return "0:00:00.00";
  const h = Number(m[1]);
  const mm = m[2];
  const ss = m[3];
  const cs = String(Math.floor(Number(m[4]) / 10)).padStart(2, "0");
  return `${h}:${mm}:${ss}.${cs}`;
};

const buildAssFromSrt = (srtPath, assPath, opts) => {
  const raw = fs.readFileSync(srtPath, "utf8").trim();
  const blocks = raw.split(/\r?\n\r?\n/).filter(Boolean);
  const scaleFont = opts.fontSize * (opts.height / 960);
  const scaleOutline = (3.2 * (opts.height / 960)).toFixed(1);
  const scaleShadow = (1.6 * (opts.height / 960)).toFixed(1);
  const marginX = Math.round(36 * (opts.width / 540));
  const marginV = Math.round(opts.marginV * (opts.height / 960));

  const header = `[Script Info]
Title: Jembatan yang Runtuh karena Lagu
ScriptType: v4.00+
PlayResX: ${opts.width}
PlayResY: ${opts.height}
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${opts.font},${Math.round(scaleFont)},&H00FFFFFF,&H0000FFFF,&H00120E18,&H80000000,-1,0,0,0,100,100,0.4,0,1,${scaleOutline},${scaleShadow},2,${marginX},${marginX},${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = blocks.map((block) => {
    const lines = block.split(/\r?\n/);
    const timeLine = lines.find((l) => l.includes("-->"));
    if (!timeLine) return "";
    const [startStr, endStr] = timeLine.split("-->");
    const timeIdx = lines.indexOf(timeLine);
    const text = lines.slice(timeIdx + 1).join("\\N");
    return `Dialogue: 0,${srtTimeToAss(startStr)},${srtTimeToAss(endStr)},Default,,0,0,0,,${text}`;
  }).filter(Boolean);

  fs.mkdirSync(path.dirname(assPath), { recursive: true });
  fs.writeFileSync(assPath, header + events.join("\n") + "\n", "utf8");
  return events.length;
};

// ---------------- Helper Playwright CLI ----------------
const runPw = (session, args, timeout = 90000) =>
  execFileSync("playwright-cli", [`-s=${session}`, ...args], {
    maxBuffer: 45 * 1024 * 1024,
    timeout,
    encoding: "utf8",
  });

const openBrowser = (opts) => {
  const renderUrl = `${opts.url.replace(/\/$/, "")}/?render=1&w=${opts.width}&h=${opts.height}`;
  try { runPw(opts.session, ["close"], 10000); } catch {}
  console.log(`Membuka browser (${opts.session}) -> ${renderUrl}`);
  runPw(opts.session, ["open", renderUrl], 60000);
  runPw(opts.session, ["resize", String(opts.width), String(opts.height)], 15000);

  for (let attempt = 0; attempt < 45; attempt++) {
    try {
      const out = runPw(opts.session, ["eval", "Boolean(window.__bridgeRender && window.__bridgeRender.ready)"], 10000);
      if (out.includes("true")) {
        console.log("Viewport 3D siap untuk dirender.");
        return;
      }
    } catch {}
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  }
  throw new Error("Timeout menunggu window.__bridgeRender.ready");
};

// Escape path untuk filter `ass=` FFmpeg
const escapeFilterPath = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");

// ---------------- Capture frames ----------------
const captureFrames = (opts) => {
  const seqCount = Math.ceil(opts.totalFrames / opts.step);
  const startIdx = opts.start;
  const endIdx = opts.end !== null ? Math.min(seqCount, opts.end) : seqCount;
  fs.mkdirSync(opts.framesDir, { recursive: true });

  const todo = [];
  let skipped = 0;
  for (let idx = startIdx; idx < endIdx; idx++) {
    let f = Math.min(opts.totalFrames - 1, idx * opts.step);
    // Pastikan kilat putih 4-frame setelah hook (f130) tetap kena saat step=3
    if (opts.step === 3) {
      if (idx === 44) f = 130;
      else if (idx === 45) f = 133;
    }
    const file = path.join(opts.framesDir, `seq_${String(idx).padStart(4, "0")}.jpg`);
    if (fs.existsSync(file) && fs.statSync(file).size > 3000) {
      skipped++;
      continue;
    }
    todo.push({ idx, f, file });
  }

  console.log(`Target frame: ${endIdx - startIdx} | Sudah ada: ${skipped} | Perlu dirender: ${todo.length} (step=${opts.step}, batch=${opts.batch})`);
  if (todo.length === 0) return seqCount;

  const t0 = Date.now();
  let rendered = 0;

  try {
    openBrowser(opts);
    for (let i = 0; i < todo.length; i += opts.batch) {
      const slice = todo.slice(i, i + opts.batch);
      const fList = slice.map((x) => x.f);
      const expr = `JSON.stringify([${fList.join(",")}].map(f => window.__bridgeRender.renderFrameBase64(f, ${opts.quality})))`;

      let ok = false;
      for (let retry = 0; retry < 3 && !ok; retry++) {
        try {
          const out = runPw(opts.session, ["eval", expr], 120000);
          const m = out.match(/### Result\s*"([\s\S]*?)"\s*### Ran Playwright code/);
          if (!m) throw new Error("Output base64 JSON tidak ditemukan");
          const arr = JSON.parse(JSON.parse(`"${m[1]}"`));
          if (!Array.isArray(arr) || arr.length !== slice.length) {
            throw new Error(`Jumlah frame tidak sesuai: ${arr?.length}`);
          }
          for (let j = 0; j < slice.length; j++) {
            const buf = Buffer.from(arr[j], "base64");
            if (buf.length < 3000) throw new Error(`Buffer terlalu kecil di idx=${slice[j].idx}`);
            fs.writeFileSync(slice[j].file, buf);
          }
          ok = true;
          rendered += slice.length;
        } catch (err) {
          console.error(`Retry batch ${slice[0].idx}..${slice[slice.length - 1].idx} (${retry + 1}/3): ${err.message}`);
          if (retry === 1) {
            openBrowser(opts);
          }
        }
      }
      if (!ok) throw new Error(`Gagal merender batch mulai idx=${slice[0].idx}`);

      if (rendered % 40 === 0 || i + opts.batch >= todo.length) {
        const dt = (Date.now() - t0) / 1000;
        const avg = dt / Math.max(1, rendered);
        const eta = Math.round((todo.length - rendered) * avg);
        console.log(`Progress ${rendered}/${todo.length} (${((rendered / todo.length) * 100).toFixed(1)}%) | ${avg.toFixed(2)}s/f | ETA ~${eta}s`);
      }
    }
  } finally {
    try { runPw(opts.session, ["close"], 15000); } catch {}
    console.log("Browser ditutup.");
  }
  return seqCount;
};

// ---------------- Encode MP4 + audio + subtitle ----------------
const encodeVideo = (opts) => {
  const inputFps = opts.sourceFps / opts.step;
  const tmpDir = path.dirname(opts.framesDir);
  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  // Siapkan audio: gunakan --audio jika diberikan, atau cadangkan audio dari MP4 lama
  let audioPath = opts.audio;
  const tempAudio = path.join(tmpDir, "existing_audio.m4a");
  if (!audioPath && opts.keepExistingAudio && fs.existsSync(opts.out)) {
    console.log(`Mencadangkan audio dari ${opts.out}...`);
    try {
      execFileSync("ffmpeg", ["-y", "-v", "error", "-i", opts.out, "-vn", "-c:a", "copy", tempAudio]);
      if (fs.existsSync(tempAudio) && fs.statSync(tempAudio).size > 1024) {
        audioPath = tempAudio;
      }
    } catch {
      console.warn("Tidak ada trek audio yang bisa dicadangkan dari MP4 lama.");
    }
  }

  // Siapkan subtitle ASS dari SRT
  const filters = [`scale=${opts.width}:${opts.height}:flags=lanczos`];
  let assPath = "";
  if (!opts.noSub && opts.srt && fs.existsSync(opts.srt)) {
    assPath = path.join(tmpDir, "subtitles.ass");
    const cueCount = buildAssFromSrt(opts.srt, assPath, opts);
    console.log(`Mengonversi ${cueCount} cue subtitle dari ${opts.srt} -> ${assPath}`);
    filters.push(`ass='${escapeFilterPath(assPath)}'`);
  }
  filters.push("format=yuv420p");

  const tempOut = path.join(tmpDir, "output_tmp.mp4");
  const ffArgs = [
    "-y",
    "-v", "error",
    "-framerate", String(inputFps),
    "-i", path.join(opts.framesDir, "seq_%04d.jpg"),
  ];
  if (audioPath && fs.existsSync(audioPath)) {
    ffArgs.push("-i", audioPath);
  }
  ffArgs.push(
    "-vf", filters.join(","),
    "-r", String(opts.outputFps),
    "-c:v", "libx264",
    "-preset", opts.preset,
    "-crf", String(opts.crf),
  );
  if (audioPath && fs.existsSync(audioPath)) {
    const ext = path.extname(audioPath).toLowerCase();
    if (ext === ".m4a" || ext === ".aac") {
      ffArgs.push("-c:a", "copy");
    } else {
      ffArgs.push("-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2");
    }
    ffArgs.push("-shortest");
  }
  ffArgs.push("-movflags", "+faststart", tempOut);

  console.log(`Encoding MP4 (${inputFps.toFixed(2)} fps animasi -> ${opts.outputFps} fps, ${opts.width}x${opts.height})...`);
  execFileSync("ffmpeg", ffArgs, { stdio: "inherit" });
  fs.renameSync(tempOut, opts.out);

  // Perbarui poster dari frame hook (sekitar f60 / seq_0020 saat step=3)
  const posterIdx = Math.min(Math.floor(60 / opts.step), Math.ceil(opts.totalFrames / opts.step) - 1);
  const posterSrc = path.join(opts.framesDir, `seq_${String(posterIdx).padStart(4, "0")}.jpg`);
  if (opts.poster && fs.existsSync(posterSrc)) {
    fs.mkdirSync(path.dirname(opts.poster), { recursive: true });
    execFileSync("ffmpeg", [
      "-y", "-v", "error",
      "-i", posterSrc,
      "-vf", `scale=${opts.width}:${opts.height}:flags=lanczos`,
      "-q:v", "2",
      opts.poster,
    ]);
    console.log(`Poster diperbarui: ${opts.poster}`);
  }

  // Tampilkan ringkasan ffprobe
  const info = execFileSync("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration,size",
    "-show_entries", "stream=codec_name,width,height,r_frame_rate,sample_rate,channels",
    "-of", "default=noprint_wrappers=1",
    opts.out,
  ], { encoding: "utf8" });
  console.log(`\nSelesai! Output: ${opts.out}\n${info.trim()}`);

  if (opts.clean) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log(`Folder sementara dibersihkan: ${tmpDir}`);
  }
};

// ---------------- Main ----------------
const opts = parseArgs(process.argv.slice(2));
if (!opts.encodeOnly) {
  captureFrames(opts);
}
encodeVideo(opts);

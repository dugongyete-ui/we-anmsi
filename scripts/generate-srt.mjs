#!/usr/bin/env node
/**
 * Generator file subtitle Bahasa Indonesia (.srt) yang sinkron dengan
 * 15 shot narasi "Jembatan yang Runtuh karena Lagu".
 *
 * Ubah array `CUES` di bawah jika Anda mengganti naskah atau durasi voiceover.
 */

import fs from "node:fs";
import path from "node:path";

const OUT_SRT = process.argv[2] ?? "public/renders/jembatan-runtuh-id.srt";

/** Format: [detikMulai, detikSelesai, teksSubtitle] */
const CUES = [
  // Shot 1 (0.04–4.20)
  [0.04, 2.05, "74 tentara merobohkan\njembatan besi"],
  [2.05, 4.20, "hanya dengan berjalan\nmelewatinya."],
  // Shot 2 (4.38–9.32)
  [4.38, 6.80, "Tahun 1831, jembatan baru\ndi atas sungai ini"],
  [6.80, 9.32, "jadi kebanggaan\nwarga kota."],
  // Shot 3 (9.48–14.69)
  [9.48, 12.00, "Mereka berbaris pulang\nempat sejajar,"],
  [12.00, 14.69, "sepatu bot mengentak\ndi detik yang sama persis."],
  // Shot 4 (14.85–17.69)
  [14.85, 17.69, "Di tengah jembatan,\ndeknya mulai memantul di kaki mereka."],
  // Shot 5 (17.85–21.33)
  [17.85, 19.65, "Orang biasa pasti melambat,"],
  [19.65, 21.33, "tapi mereka malah\nmenganggapnya lucu."],
  // Shot 6 (21.48–26.86)
  [21.48, 24.05, "Seseorang mulai bersiul\nlagu mars,"],
  [24.05, 26.86, "dan satu barisan mengentak\nmakin keras mengikuti irama."],
  // Shot 7 (27.48–31.60)
  [27.48, 29.55, "Pantulan membesar,\nrantai mengerang,"],
  [29.55, 31.60, "tak seorang pun\nmau kalah langkah."],
  // Shot 8 (32.95–37.24)
  [32.95, 34.80, "Lalu satu baut patah,"],
  [34.80, 37.24, "dan ujung jembatan ambruk\njatuh ke sungai."],
  // Shot 9 (37.85–40.29)
  [37.85, 40.29, "Untungnya, sungai itu cuma\nsedalam setengah meter."],
  // Shot 10 (40.45–43.35)
  [40.45, 43.35, "Sialnya, sungai itu cuma\nsedalam setengah meter."],
  // Shot 11 (43.48–46.95)
  [43.48, 46.95, "Begini, setiap jembatan punya\nirama goyangan alaminya sendiri."],
  // Shot 12 (47.08–52.73)
  [47.08, 49.45, "Pernah mendorong anak\ndi ayunan?"],
  [49.45, 52.73, "Dorongan kecil yang pas waktunya\nbikin ayunan naik makin tinggi."],
  // Shot 13 (54.05–57.75)
  [54.05, 57.75, "74 tentara tadi mendorong\njembatan itu seperti ayunan."],
  // Shot 14 (57.88–62.01)
  [57.88, 59.90, "Tak ada korban jiwa,\ntapi lahir aturan:"],
  [59.90, 62.01, "dilarang menyeberang\nserempak."],
  // Shot 15 (62.15–66.22)
  [62.15, 64.25, "Kini pasukan paling disiplin pun"],
  [64.25, 66.22, "menyeberangi jembatan\nseperti rombongan turis."],
];

const formatSrtTime = (sec) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.round((sec - Math.floor(sec)) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
};

const content = CUES.map(
  ([start, end, text], idx) =>
    `${idx + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${text}\n`
).join("\n");

fs.mkdirSync(path.dirname(OUT_SRT), { recursive: true });
fs.writeFileSync(OUT_SRT, content, "utf8");
console.log(`Subtitle ditulis: ${OUT_SRT} (${CUES.length} cue)`);

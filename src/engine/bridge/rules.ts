import { FPS, TOTAL, SHOTS, XFADE, FLASH_AT, shotAt, layersAt, bridgeState, dofAt, camAt } from './story';
import type { ShotDef, Light, Crowd } from './story';
import type { Expr } from './toon';

export const EXPRESSIONS: Expr[] = [
  'neutral',
  'stern',
  'grin',
  'laugh',
  'whistle',
  'nervous',
  'shock',
  'relief',
  'relief_open',
  'dazed',
  'pained',
  'smile',
  'smile_closed',
  'lick',
];

export const EXPRESSION_LABELS: Record<Expr, string> = {
  neutral: 'Netral',
  stern: 'Serius',
  grin: 'Menyeringai',
  laugh: 'Tertawa',
  whistle: 'Bersiul',
  nervous: 'Gugup',
  shock: 'Terkejut',
  relief: 'Lega',
  relief_open: 'Lega Terbuka',
  dazed: 'Linglung',
  pained: 'Kesakitan',
  smile: 'Senyum',
  smile_closed: 'Senyum Tutup',
  lick: 'Menjilat',
};

export type ShotNarration = {
  id: number;
  label: string;
  beat: string;
  line: string;
  cameraNote: string;
};

export const SHOT_META: ShotNarration[] = [
  { id: 1, label: 'Hook (Flash-Forward)', beat: 'Pembuka', line: 'Tujuh puluh empat tentara merobohkan jembatan besi hanya dengan berjalan melewatinya.', cameraNote: 'Wide 3/4 depan -> MS sejajar mata -> level sepatu bot, roll 4,6°' },
  { id: 2, label: 'Kota & Kebanggaan', beat: 'Latar', line: 'Tahun 1831, jembatan baru yang melintasi sungai ini menjadi kebanggaan seluruh warga kota.', cameraNote: 'Establishing cakrawala + rumah tepi sungai, kilat putih di f130' },
  { id: 3, label: 'Empat Sejajar', beat: 'Eskalasi 1', line: 'Para tentara berbaris pulang empat sejajar, setiap sepatu bot menghantam papan kayu di detik yang sama persis.', cameraNote: 'MS barisan depan -> luncuran CU sepatu bot rendah (40 f)' },
  { id: 4, label: 'Pantulan Pertama', beat: 'Eskalasi 2', line: 'Di tengah jembatan, deknya mulai memantul di bawah kaki mereka.', cameraNote: 'Elevasi samping -> dorongan rendah + roll saat memantul' },
  { id: 5, label: 'Barisan Terhibur', beat: 'Eskalasi 3', line: 'Orang biasa pasti langsung melambat, tapi mereka malah menganggapnya lucu.', cameraNote: 'MS wajah -> roll lebih dekat saat menyeringai datar' },
  { id: 6, label: 'Si Bersiul', beat: 'Eskalasi 4', line: 'Seseorang mulai bersiul lagu mars, dan satu barisan mengentak makin keras mengikuti irama.', cameraNote: 'CU si bersiul -> high wide -> 3/4 depan rendah' },
  { id: 7, label: 'Rantai Mengerang', beat: 'Eskalasi 5', line: 'Pantulan membesar, rantai besi mengerang, tak seorang pun mau kalah langkah.', cameraNote: 'Wide depan -> CU rantai -> barisan depan gugup' },
  { id: 8, label: 'Baut Patah', beat: 'Klimaks', line: 'Lalu satu baut patah, dan seluruh ujung jembatan langsung ambruk jatuh ke sungai.', cameraNote: 'Insert baut jangkar -> whip follow -> aerial -> jatuh ke sungai' },
  { id: 9, label: 'Untungnya', beat: 'Ironi A', line: 'Untungnya, sungai itu cuma sedalam setengah meter.', cameraNote: 'Sejajar permukaan sungai, tentara duduk bersambung ke shot 10' },
  { id: 10, label: 'Sialnya', beat: 'Ironi B', line: 'Sialnya, sungai itu cuma sedalam setengah meter.', cameraNote: 'Push-in tipis dengan roll +0,04 rad' },
  { id: 11, label: 'Irama Alami', beat: 'Penjelasan', line: 'Begini, setiap jembatan punya irama goyangan alaminya sendiri.', cameraNote: 'Wide senja keemasan jembatan bergoyang (zoom push)' },
  { id: 12, label: 'Analogi Ayunan', beat: 'Analogi', line: 'Pernah mendorong anak di ayunan? Setiap dorongan itu kecil, tapi kalau waktunya pas, ayunan naik makin tinggi.', cameraNote: 'Ayunan taman senja, rangka-A tali ganda, semak latar depan' },
  { id: 13, label: 'Resonansi Serempak', beat: 'Penjelasan B', line: 'Tujuh puluh empat tentara yang melangkah serempak sedang mendorong jembatan itu seperti ayunan.', cameraNote: 'Samping senja, 2,45 m di atas dek melewati pagar' },
  { id: 14, label: 'Aturan Baru', beat: 'Akibat', line: 'Tak ada yang meninggal, tapi tentara membuat aturan baru: jangan pernah menyeberang jembatan serempak.', cameraNote: 'Tentara linglung di tepian -> perwira memasang papan larangan' },
  { id: 15, label: 'Twist Akhir', beat: 'Twist', line: 'Jadi sekarang, pasukan paling disiplin di dunia pun menyeberangi setiap jembatan seperti rombongan turis.', cameraNote: 'Tentara berjalan santai -> punch push -> crane Bezier keluar' },
];

export type ScriptBeatKey = 'hook' | 'setting' | 'escalation' | 'snap' | 'deadpan' | 'explanation' | 'consequence' | 'twist';

export type ScriptBeat = {
  key: ScriptBeatKey;
  title: string;
  guidance: string;
  targetWords: string;
  text: string;
};

export const DEFAULT_SCRIPT_BEATS: ScriptBeat[] = [
  {
    key: 'hook',
    title: '01. Hook (Pembuka)',
    guidance: 'Sampaikan paradoks sebagai fakta di kalimat pertama. Tanpa intro, tanpa basa-basi.',
    targetWords: '8–16 kata',
    text: 'Tujuh puluh empat tentara merobohkan jembatan besi hanya dengan berjalan melewatinya.',
  },
  {
    key: 'setting',
    title: '02. Latar Cerita',
    guidance: 'Tahun, tempat, dan detail kebanggaan yang konkret.',
    targetWords: '12–20 kata',
    text: 'Tahun 1831, jembatan baru yang melintasi sungai ini menjadi kebanggaan seluruh warga kota.',
  },
  {
    key: 'escalation',
    title: '03. Eskalasi (3–5 beat)',
    guidance: 'Tiap beat makin besar; tokoh lain meremehkan; detail fisik terus meningkat.',
    targetWords: '45–80 kata',
    text: 'Para tentara berbaris pulang empat sejajar, setiap sepatu bot menghantam papan kayu di detik yang sama persis. Di tengah jembatan, deknya mulai memantul di bawah kaki mereka. Orang biasa pasti langsung melambat, tapi mereka malah menganggapnya lucu. Seseorang mulai bersiul lagu mars, dan satu barisan mengentak makin keras mengikuti irama. Pantulan membesar, rantai besi mengerang, tak seorang pun mau kalah langkah.',
  },
  {
    key: 'snap',
    title: '04. Momen Patah',
    guidance: 'Satu momen visual tunggal ketika mekanisme gagal total.',
    targetWords: '10–18 kata',
    text: 'Lalu satu baut patah, dan seluruh ujung jembatan langsung ambruk jatuh ke sungai.',
  },
  {
    key: 'deadpan',
    title: '05. Kalimat Datar Ganda',
    guidance: 'Balikkan fakta yang sama dua kali ("Untungnya ... / Sialnya ...").',
    targetWords: '10–18 kata',
    text: 'Untungnya, sungai itu cuma sedalam setengah meter. Sialnya, sungai itu cuma sedalam setengah meter.',
  },
  {
    key: 'explanation',
    title: '06. Poros & Analogi Sehari-hari',
    guidance: 'Awali dengan "Begini," lalu jelaskan fisikanya lewat satu analogi akrab.',
    targetWords: '35–55 kata',
    text: 'Begini, setiap jembatan punya irama goyangan alaminya sendiri. Pernah mendorong anak di ayunan? Setiap dorongan itu kecil, tapi kalau waktunya pas, ayunan naik makin tinggi. Tujuh puluh empat tentara yang melangkah serempak sedang mendorong jembatan itu seperti ayunan.',
  },
  {
    key: 'consequence',
    title: '07. Akibat Nyata',
    guidance: 'Aturan atau dampak nyata di dunia setelah kejadian itu.',
    targetWords: '10–18 kata',
    text: 'Tak ada yang meninggal, tapi tentara membuat aturan baru: jangan pernah menyeberang jembatan serempak.',
  },
  {
    key: 'twist',
    title: '08. Twist Penutup',
    guidance: 'Payoff ironis pendek yang berakhir tepat di kata terakhir.',
    targetWords: '10–18 kata',
    text: 'Jadi sekarang, pasukan paling disiplin di dunia pun menyeberangi setiap jembatan seperti rombongan turis.',
  },
];

export type PaceEvaluation = {
  wordCount: number;
  estSeconds: number;
  targetFps: number;
  estFrames: number;
  status: 'short' | 'ideal' | 'long';
  beatChecks: {
    hasHook: boolean;
    hasPivot: boolean;
    hasAnalogy: boolean;
    hasDeadpan: boolean;
    noCaptionsNote: string;
  };
};

export const INDONESIAN_WPS = 2.9;

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

/** Evaluates a script against the STYLE_BIBLE.md 55-70s duration target at brisk Indonesian narration (~2.9 kata/detik). */
export function evaluateScriptPace(beats: ScriptBeat[], wps = INDONESIAN_WPS): PaceEvaluation {
  const fullText = beats.map((b) => b.text).join(' ');
  const wordCount = countWords(fullText);
  const estSeconds = wordCount / wps;
  const estFrames = Math.round(estSeconds * FPS);
  const status: PaceEvaluation['status'] = estSeconds < 50 ? 'short' : estSeconds > 72 ? 'long' : 'ideal';

  const lower = fullText.toLowerCase();
  const hookWords = countWords(beats.find((b) => b.key === 'hook')?.text ?? '');
  return {
    wordCount,
    estSeconds: Number(estSeconds.toFixed(1)),
    targetFps: FPS,
    estFrames,
    status,
    beatChecks: {
      hasHook: hookWords >= 8 && hookWords <= 20,
      hasPivot:
        lower.includes('begini,') ||
        lower.includes('begini ') ||
        lower.includes('soalnya') ||
        lower.includes('you see,'),
      hasAnalogy:
        lower.includes('pernah ') ||
        lower.includes('seperti ') ||
        lower.includes('bayangkan') ||
        lower.includes('ibarat') ||
        lower.includes('like a '),
      hasDeadpan:
        (lower.includes('untungnya') && lower.includes('sialnya')) ||
        (lower.includes('luckily') && lower.includes('unluckily')),
      noCaptionsNote: 'Teks subtitle dimatikan secara default (sesuai SKILL.md)',
    },
  };
}

export function formatTimecode(frame: number, fps = FPS): string {
  const clamped = Math.max(0, Math.min(TOTAL - 1, Math.floor(frame)));
  const totalSeconds = clamped / fps;
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  const remFrames = clamped % fps;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(remFrames).padStart(2, '0')}`;
}

export function getFrameTelemetry(frame: number) {
  const f = Math.max(0, Math.min(TOTAL - 1, Math.round(frame)));
  const shot: ShotDef = shotAt(f);
  const t = f / FPS;
  const layers = layersAt(f);
  const bState = bridgeState(shot.id, t);
  const dof = dofAt(f);
  const cam = camAt(shot.id, f);
  const meta = SHOT_META.find((m) => m.id === shot.id);
  const isFlash = f >= FLASH_AT && f < FLASH_AT + 4;
  return { frame: f, t, shot, layers, bState, dof, cam, meta, isFlash };
}

export function buildShotsJson() {
  return {
    project: 'Jembatan yang Runtuh karena Lagu',
    language: 'id-ID',
    engine: 'claude-animated-shorts / templates/bridge',
    fps: FPS,
    totalFrames: TOTAL,
    durationSec: Number((TOTAL / FPS).toFixed(2)),
    resolution: { preview: '1080x1920', final2K: '1440x2560', scale: 1.3333 },
    flashAtFrame: FLASH_AT,
    crossfades: XFADE,
    shots: SHOTS.map((s) => {
      const meta = SHOT_META.find((m) => m.id === s.id);
      return {
        id: s.id,
        startFrame: s.a,
        endFrame: s.b,
        durationFrames: s.b - s.a,
        durationSec: Number(((s.b - s.a) / FPS).toFixed(2)),
        light: s.light as Light,
        crowd: s.crowd as Crowd,
        towns: Boolean(s.towns),
        beat: meta?.beat ?? '',
        label: meta?.label ?? `Shot ${s.id}`,
        narration: meta?.line ?? '',
      };
    }),
  };
}

export function buildScriptMarkdown(title: string, facts: string, beats: ScriptBeat[]): string {
  const pace = evaluateScriptPace(beats);
  const lines = [
    `# "${title}" — Naskah (Bahasa Indonesia)`,
    '',
    `Format: vertikal 1080x1920 (final 2K 1440x2560), ${FPS} fps, ~${pace.estSeconds} dtk (${pace.wordCount} kata pada ${INDONESIAN_WPS} kata/detik).`,
    `Fakta & Sumber: ${facts}`,
    '',
    ...beats.flatMap((b) => [`## ${b.title}`, b.text.trim(), '']),
  ];
  return lines.join('\n');
}

export type ChecklistItem = {
  id: string;
  area: 'Naskah' | 'Dunia & Warna' | 'Tinta & Post' | 'Karakter' | 'Kamera' | 'Audio & QA';
  rule: string;
  target: string;
};

export const CONSISTENCY_CHECKLIST: ChecklistItem[] = [
  { id: 'c1', area: 'Naskah', rule: 'Hook menyatakan paradoks sebagai fakta di kalimat pertama (tanpa intro atau logo)', target: '8–16 kata' },
  { id: 'c2', area: 'Naskah', rule: 'Tempo suara stabil dengan jeda minimal (total jeda >0,25 dtk <1 dtk)', target: '2,6–3,2 kata/dtk' },
  { id: 'c3', area: 'Naskah', rule: 'Poros penjelasan memakai "Begini," diikuti satu analogi fisik akrab', target: 'Beat 6' },
  { id: 'c4', area: 'Naskah', rule: 'Tanpa subtitle/label tertulis di video kecuali diminta khusus', target: 'Frame bersih' },
  { id: 'c5', area: 'Dunia & Warna', rule: 'Langit siang atas #3e7fd2–#5e93d9, horizon lebih terang, kabut sewarna horizon', target: '25 → 300/420 m' },
  { id: 'c6', area: 'Dunia & Warna', rule: 'Senja keemasan memakai horizon persik #ffd08a dan bayangan biru-ungu (bukan cokelat)', target: 'az 6° / el 7°' },
  { id: 'c7', area: 'Dunia & Warna', rule: 'Papan tanda yang kena sinar samping harus memakai material unlit agar terbaca', target: 'Keterbacaan' },
  { id: 'c8', area: 'Tinta & Post', rule: 'Tinta dunia berjalan di pass terpisah SEBELUM LensBlur (jangan digabung)', target: '#030303, 5,1→3,3 px' },
  { id: 'c9', area: 'Tinta & Post', rule: 'Kartu karakter, langit, awan, dan asap berada di layer NOINK', target: 'layer 3' },
  { id: 'c10', area: 'Tinta & Post', rule: 'Bloom khusus emisif (thr 1.0), tone map NEUTRAL, grade display-referred, grain OFF', target: 'MSAA 4' },
  { id: 'c11', area: 'Karakter', rule: 'Rasio kepala kacang h/w ~0,94, tinta plum #241726, TANPA blush, TANPA catchlight mata', target: '3,5 tinggi kepala' },
  { id: 'c12', area: 'Karakter', rule: 'Ayun jalan 3–7%, condong 1–7°, kedip tiap 0,5–2,3 dtk (4 f)', target: 'langkah 0,8 m' },
  { id: 'c13', area: 'Karakter', rule: 'Rim keemasan hanya di DALAM (jangan salinan siluet luar tergeser)', target: 'cardshade.ts' },
  { id: 'c14', area: 'Kamera', rule: 'Tiap tahanan tetap merayap (0,15–0,35 %/f, 0,6 %/f di kata kunci); tanpa diam ≥4 f', target: 'Anti beku' },
  { id: 'c15', area: 'Kamera', rule: 'Luncuran pakai smootherstep 18–40 f; benturan tendang-balik meluruh 7 f', target: 'roll 4–5°' },
  { id: 'c16', area: 'Kamera', rule: 'DOF aktif ~1/3 durasi (cInf 10–16 px di 1080), wide/aerial tetap tajam', target: 'Fokus di mata' },
  { id: 'c17', area: 'Audio & QA', rule: 'Mux render 2K akhir dengan -map 0:v:0 -map 1:a:0 (audio Remotion senyap)', target: 'mix.wav 48 kHz' },
  { id: 'c18', area: 'Audio & QA', rule: 'Mix standar: musik +3 dB, SFX -6 dB, vokal tetap; loudness -14/-15 LUFS', target: 'short_qa.py' },
];

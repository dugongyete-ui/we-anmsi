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

export type ShotNarration = {
  id: number;
  label: string;
  beat: string;
  line: string;
  cameraNote: string;
};

export const SHOT_META: ShotNarration[] = [
  { id: 1, label: 'Hook (Flash-Forward)', beat: 'Hook', line: 'Seventy-four soldiers knocked down an iron bridge just by walking across it.', cameraNote: 'Wide 3/4 front -> eye-level MS -> boot level, 4.6° roll' },
  { id: 2, label: 'Town & Pride', beat: 'Setting', line: "It's 1831, and the brand new bridge over the river is the pride of the whole town.", cameraNote: 'Establishing skyline + riverfront houses, white flash at f130' },
  { id: 3, label: 'Four Abreast', beat: 'Escalation 1', line: 'The men are marching home four across, every boot hitting the planks at the exact same moment.', cameraNote: 'Front row MS -> low boot CU glide (40 f)' },
  { id: 4, label: 'First Bounce', beat: 'Escalation 2', line: 'Halfway over, the bridge starts bouncing under their feet.', cameraNote: 'Side elevation -> low push + roll on bounce' },
  { id: 5, label: 'Amused Column', beat: 'Escalation 3', line: "A normal person would slow down, but these guys think it's hilarious.", cameraNote: 'MS faces -> closer roll on deadpan grin' },
  { id: 6, label: 'The Whistler', beat: 'Escalation 4', line: 'Somebody starts whistling a marching tune, and the whole column stomps along to it, a little harder every step.', cameraNote: 'Whistler CU -> high wide -> low 3/4 front' },
  { id: 7, label: 'Chains Groan', beat: 'Escalation 5', line: 'The bounce gets bigger, the chains start groaning, and nobody wants to be the one who breaks step.', cameraNote: 'Ahead wide -> chain CU -> nervous front row' },
  { id: 8, label: 'The Bolt Snaps', beat: 'Snap', line: 'Then a single bolt snaps, and the whole end of the bridge drops into the river.', cameraNote: 'Anchor bolt insert -> whip follow -> aerial -> river drop' },
  { id: 9, label: 'Luckily', beat: 'Deadpan A', line: 'Luckily, the river was only two feet deep.', cameraNote: 'River eye-level sitting soldiers, continuous across shot 10' },
  { id: 10, label: 'Unluckily', beat: 'Deadpan B', line: 'Unluckily, the river was only two feet deep.', cameraNote: 'Slight push-in with +0.04 rad roll' },
  { id: 11, label: 'Natural Rhythm', beat: 'Explanation', line: 'You see, every bridge has a rhythm it naturally likes to sway at.', cameraNote: 'Golden hour wide bridge sway (zoom push)' },
  { id: 12, label: 'Park Swing Analogy', beat: 'Analogy', line: 'Ever pushed a kid on a swing? Each push is tiny, but if they all land at just the right moment, the swing goes higher and higher.', cameraNote: 'Golden park swing, double-rope A-frame, foreground bush' },
  { id: 13, label: 'Resonance Match', beat: 'Explanation B', line: 'Seventy-four men stepping together were pushing that bridge like a swing.', cameraNote: 'Golden side view, 2.45 m above deck over rail' },
  { id: 14, label: 'The New Rule', beat: 'Consequence', line: 'Nobody died, but the army made a rule: never cross a bridge in step.', cameraNote: 'Dazed soldiers on bank -> officer hammering sign' },
  { id: 15, label: 'Callback Twist', beat: 'Twist', line: 'So now, the best drilled soldiers in the world cross every bridge like a crowd of tourists.', cameraNote: 'Tourists strolling -> punch push -> curved Bezier crane out' },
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
    title: '01. Hook',
    guidance: 'Paradox stated as fact in sentence 1. No setup, no intro.',
    targetWords: '10–16 words',
    text: 'Seventy-four soldiers knocked down an iron bridge just by walking across it.',
  },
  {
    key: 'setting',
    title: '02. Setting',
    guidance: 'Year, place, concrete pride detail in present tense.',
    targetWords: '14–22 words',
    text: "It's 1831, and the brand new bridge over the river is the pride of the whole town.",
  },
  {
    key: 'escalation',
    title: '03. Escalation (3–5 beats)',
    guidance: 'Each beat gets bigger; others mock or doubt; physical detail climbs.',
    targetWords: '55–85 words',
    text: "The men are marching home four across, every boot hitting the planks at the exact same moment. Halfway over, the bridge starts bouncing under their feet. A normal person would slow down, but these guys think it's hilarious. Somebody starts whistling a marching tune, and the whole column stomps along to it, a little harder every step. The bounce gets bigger, the chains start groaning, and nobody wants to be the one who breaks step.",
  },
  {
    key: 'snap',
    title: '04. Snap',
    guidance: 'Single visual moment where the mechanism fails.',
    targetWords: '14–20 words',
    text: 'Then a single bolt snaps, and the whole end of the bridge drops into the river.',
  },
  {
    key: 'deadpan',
    title: '05. Deadpan Double Line',
    guidance: 'Flip the same fact twice ("Luckily ... / Unluckily ...").',
    targetWords: '14–20 words',
    text: 'Luckily, the river was only two feet deep. Unluckily, the river was only two feet deep.',
  },
  {
    key: 'explanation',
    title: '06. Pivot & Everyday Analogy',
    guidance: 'Open with "You see," and explain the physics with one vivid analogy.',
    targetWords: '40–60 words',
    text: 'You see, every bridge has a rhythm it naturally likes to sway at. Ever pushed a kid on a swing? Each push is tiny, but if they all land at just the right moment, the swing goes higher and higher. Seventy-four men stepping together were pushing that bridge like a swing.',
  },
  {
    key: 'consequence',
    title: '07. Consequence',
    guidance: 'The real-world rule or outcome it created.',
    targetWords: '12–18 words',
    text: 'Nobody died, but the army made a rule: never cross a bridge in step.',
  },
  {
    key: 'twist',
    title: '08. Callback Twist',
    guidance: 'Short ironic payoff ending on the last spoken word.',
    targetWords: '14–20 words',
    text: 'So now, the best drilled soldiers in the world cross every bridge like a crowd of tourists.',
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

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

/** Evaluates a script against the STYLE_BIBLE.md measured 3.7 words/s median and 55-70s duration target. */
export function evaluateScriptPace(beats: ScriptBeat[], wps = 3.7): PaceEvaluation {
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
      hasPivot: lower.includes('you see,') || lower.includes('you see '),
      hasAnalogy: lower.includes('ever ') || lower.includes('like a ') || lower.includes('imagine ') || lower.includes('think about'),
      hasDeadpan: lower.includes('luckily') && lower.includes('unluckily'),
      noCaptionsNote: 'Captions disabled by default (per SKILL.md)',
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
    project: 'The Bridge That Fell for a Song',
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
    `# "${title}" — Script`,
    '',
    `Format: vertical 1080x1920 (2K final 1440x2560), ${FPS} fps, ~${pace.estSeconds} s (${pace.wordCount} words at 3.7 words/s).`,
    `Facts: ${facts}`,
    '',
    ...beats.flatMap((b) => [`## ${b.title}`, b.text.trim(), '']),
  ];
  return lines.join('\n');
}

export type ChecklistItem = {
  id: string;
  area: 'Script' | 'World & Colour' | 'Ink & Post' | 'Characters' | 'Camera' | 'Audio & QA';
  rule: string;
  target: string;
};

export const CONSISTENCY_CHECKLIST: ChecklistItem[] = [
  { id: 'c1', area: 'Script', rule: 'Hook states the paradox as fact in sentence 1 (no intro or logo)', target: '10–16 words' },
  { id: 'c2', area: 'Script', rule: 'Voice pace steady with minimal pauses (>0.25s gaps <1s total)', target: '3.5–4.1 w/s' },
  { id: 'c3', area: 'Script', rule: 'Pivot uses "You see," followed by one everyday physical analogy', target: 'Beat 6' },
  { id: 'c4', area: 'Script', rule: 'No captions or labels burned into video unless explicitly requested', target: 'Clean frame' },
  { id: 'c5', area: 'World & Colour', rule: 'Day sky top #3e7fd2–#5e93d9, horizon brighter, fog matches horizon', target: '25 → 300/420 m' },
  { id: 'c6', area: 'World & Colour', rule: 'Golden sunset uses peach horizon #ffd08a and violet-blue shadows (never brown)', target: 'az 6° / el 7°' },
  { id: 'c7', area: 'World & Colour', rule: 'Painted signs lit by side sun must use unlit material to stay readable', target: 'Readability' },
  { id: 'c8', area: 'Ink & Post', rule: 'World ink runs in its own pass BEFORE LensBlur (never merged)', target: '#030303, 5.1→3.3 px' },
  { id: 'c9', area: 'Ink & Post', rule: 'Character cards, sky, clouds, and smoke live on NOINK layer', target: 'layer 3' },
  { id: 'c10', area: 'Ink & Post', rule: 'Bloom emissive-only (thr 1.0), NEUTRAL tone map, grade display-referred, grain OFF', target: 'MSAA 4' },
  { id: 'c11', area: 'Characters', rule: 'Bean head h/w ~0.94, plum ink #241726, NO blush, NO eye catchlights', target: '3.5 head-heights' },
  { id: 'c12', area: 'Characters', rule: 'Walk bob 3–7%, lean 1–7°, blinks every 0.5–2.3s (4 f)', target: '0.8 m stride' },
  { id: 'c13', area: 'Characters', rule: 'Golden rim is INNER only (never an offset outer silhouette copy)', target: 'cardshade.ts' },
  { id: 'c14', area: 'Camera', rule: 'Every hold creeps (0.15–0.35 %/f, 0.6 %/f on punch words); no static ≥4 f', target: 'No freeze' },
  { id: 'c15', area: 'Camera', rule: 'Glides use smootherstep 18–40 f; impacts flip-kick decaying over 7 f', target: '4–5° rolls' },
  { id: 'c16', area: 'Camera', rule: 'DOF active ~1/3 screen time (cInf 10–16 px at 1080), sharp wides/aerials', target: 'Eyes in focus' },
  { id: 'c17', area: 'Audio & QA', rule: 'Mux final 2K render with -map 0:v:0 -map 1:a:0 (Remotion audio is silent)', target: 'mix.wav 48 kHz' },
  { id: 'c18', area: 'Audio & QA', rule: 'Standard mix: music +3 dB, SFX -6 dB, voice unchanged; loudness -14/-15 LUFS', target: 'short_qa.py' },
];

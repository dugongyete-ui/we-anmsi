import skillMd from '../../SKILL.md?raw';
import readmeMd from '../../README.md?raw';
import styleBibleMd from '../../references/STYLE_BIBLE.md?raw';
import scriptExampleMd from '../../templates/SCRIPT_example.md?raw';
import contextMd from '../../references/reports/CONTEXT.md?raw';
import charactersMd from '../../references/reports/characters.md?raw';
import depthMd from '../../references/reports/depth.md?raw';
import gradeMd from '../../references/reports/grade.md?raw';
import lightingMd from '../../references/reports/lighting.md?raw';
import motionMd from '../../references/reports/motion.md?raw';
import outlinesMd from '../../references/reports/outlines.md?raw';
import texturesMd from '../../references/reports/textures.md?raw';

export type DocEntry = {
  id: string;
  title: string;
  path: string;
  group: 'Core' | 'Reports' | 'Templates';
  summary: string;
  content: string;
};

export const REPO_DOCS: DocEntry[] = [
  {
    id: 'skill',
    title: 'SKILL.md',
    path: 'SKILL.md',
    group: 'Core',
    summary: 'Complete 11-step production pipeline, look targets, gotchas, and readability traps.',
    content: skillMd,
  },
  {
    id: 'style-bible',
    title: 'Style Bible',
    path: 'references/STYLE_BIBLE.md',
    group: 'Core',
    summary: 'Measured formula from 20 reference shorts: format, pacing, script beats, camera, and colour.',
    content: styleBibleMd,
  },
  {
    id: 'readme',
    title: 'README.md',
    path: 'README.md',
    group: 'Core',
    summary: 'Repository layout, installation requirements, and local Remotion workflow notes.',
    content: readmeMd,
  },
  {
    id: 'report-context',
    title: 'Shared Context',
    path: 'references/reports/CONTEXT.md',
    group: 'Reports',
    summary: 'Measurement brief shared across all seven visual analysis agents.',
    content: contextMd,
  },
  {
    id: 'report-characters',
    title: 'Characters',
    path: 'references/reports/characters.md',
    group: 'Reports',
    summary: 'Bean head ratios, plum ink #241726, limb strokes, walk bob, and blink cadence.',
    content: charactersMd,
  },
  {
    id: 'report-lighting',
    title: 'Lighting',
    path: 'references/reports/lighting.md',
    group: 'Reports',
    summary: 'Day and golden presets, two-tone shading, character tints, and inner rim rules.',
    content: lightingMd,
  },
  {
    id: 'report-outlines',
    title: 'Outlines',
    path: 'references/reports/outlines.md',
    group: 'Reports',
    summary: 'World ink pass thickness, crease thresholds, depth jumps, and NOINK separation.',
    content: outlinesMd,
  },
  {
    id: 'report-depth',
    title: 'Depth & Lens',
    path: 'references/reports/depth.md',
    group: 'Reports',
    summary: 'Thin-lens circle of confusion, fog ranges, horizon brightness, and emissive bloom.',
    content: depthMd,
  },
  {
    id: 'report-grade',
    title: 'Colour Grade',
    path: 'references/reports/grade.md',
    group: 'Reports',
    summary: 'Tone-curve knots, saturation per zone, shadow/highlight tints, and vignette.',
    content: gradeMd,
  },
  {
    id: 'report-motion',
    title: 'Camera Motion',
    path: 'references/reports/motion.md',
    group: 'Reports',
    summary: 'Smootherstep glides, creeping push-ins, roll angles, and 7-frame impact kicks.',
    content: motionMd,
  },
  {
    id: 'report-textures',
    title: 'Textures',
    path: 'references/reports/textures.md',
    group: 'Reports',
    summary: 'Canvas2D painted wood, stone, cobble, grass, chain, water, and cloud recipes.',
    content: texturesMd,
  },
  {
    id: 'script-example',
    title: 'Script Example',
    path: 'templates/SCRIPT_example.md',
    group: 'Templates',
    summary: 'Original script for "The Bridge That Fell for a Song" with verified historical facts.',
    content: scriptExampleMd,
  },
];

export const REFERENCE_FRAMES = [
  { file: 'short01_0060.jpg', label: 'Short 01 · Frame 60' },
  { file: 'short02_0060.jpg', label: 'Short 02 · Frame 60' },
  { file: 'short04_0060.jpg', label: 'Short 04 · Frame 60' },
  { file: 'short06_0060.jpg', label: 'Short 06 · Frame 60' },
  { file: 'short08_0060.jpg', label: 'Short 08 · Frame 60' },
  { file: 'short10_0060.jpg', label: 'Short 10 · Frame 60' },
  { file: 'short12_0060.jpg', label: 'Short 12 · Frame 60' },
  { file: 'short14_0060.jpg', label: 'Short 14 · Frame 60' },
  { file: 'short16_0060.jpg', label: 'Short 16 · Frame 60' },
  { file: 'short18_0060.jpg', label: 'Short 18 · Frame 60' },
  { file: 'short19_0060.jpg', label: 'Short 19 · Frame 60' },
  { file: 'short20_0060.jpg', label: 'Short 20 · Frame 60' },
];

export const PRODUCTION_COMMANDS = [
  {
    id: 'remotion-stills',
    label: 'Render look-check stills',
    command: 'node templates/scripts/bridge-stills.mjs out/bridge/x_ 100,400,1040,1450 0.5',
    note: 'Renders individual preview frames at half scale for rapid review against reference frames.',
  },
  {
    id: 'sbs-sheet',
    label: 'Build side-by-side comparison sheet',
    command: 'python3 templates/scripts/sbs_sheet.py out/sbs.jpg --ours out/bridge/x_0100.png out/bridge/x_1450.png --ref references/frames/short01_0060.jpg references/frames/short12_0060.jpg',
    note: 'Places rendered frames next to official reference frames for scoring.',
  },
  {
    id: 'audio-mix',
    label: 'Synthesize audio & master mix (-15 LUFS)',
    command: 'python3 templates/audio/mix.py',
    note: 'Generates SFX stem, march score ducked under speech, cues.md, and 48 kHz mix.wav.',
  },
  {
    id: 'render-2k',
    label: 'Render 2K vertical final (1440x2560)',
    command: 'npx remotion render src/index.ts BridgeShort out/bridge/video.mp4 --codec h264 --crf 16 --scale 1.3333',
    note: 'Keep REM/TMP pointed at a large disk. Film grain must remain OFF (~250 MB vs ~910 MB).',
  },
  {
    id: 'mux-audio',
    label: 'Mux synthesized audio (skip silent track)',
    command: 'ffmpeg -i out/bridge/video.mp4 -i templates/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k out/bridge/final.mp4',
    note: 'Required because Remotion writes a silent audio track by default.',
  },
  {
    id: 'qa-check',
    label: 'Run frame-by-frame QA audit',
    command: 'python3 templates/scripts/short_qa.py out/bridge/final.mp4 out/bridge/qa shots.json',
    note: 'Checks black, white, frozen (≥12 f), pop frames, loudness, and builds QA contact sheets.',
  },
];

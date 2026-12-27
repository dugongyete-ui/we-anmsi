import test from 'node:test';
import assert from 'node:assert/strict';
import { FPS, TOTAL, SHOTS, FLASH_AT, shotAt, layersAt } from './story';
import {
  DEFAULT_SCRIPT_BEATS,
  SHOT_META,
  EXPRESSIONS,
  buildScriptMarkdown,
  buildShotsJson,
  countWords,
  evaluateScriptPace,
  formatTimecode,
  getFrameTelemetry,
} from './rules';

test('formatTimecode formats 30fps frames accurately', () => {
  assert.equal(formatTimecode(0), '00:00:00');
  assert.equal(formatTimecode(30), '00:01:00');
  assert.equal(formatTimecode(45), '00:01:15');
  assert.equal(formatTimecode(1805), '01:00:05');
  assert.equal(formatTimecode(TOTAL + 100), formatTimecode(TOTAL - 1));
});

test('all 15 shots cover the full 2025-frame timeline contiguously', () => {
  assert.equal(SHOTS.length, 15);
  assert.equal(SHOT_META.length, 15);
  assert.equal(SHOTS[0].a, 0);
  assert.equal(SHOTS[SHOTS.length - 1].b, TOTAL);
  for (let i = 1; i < SHOTS.length; i++) {
    assert.equal(SHOTS[i].a, SHOTS[i - 1].b);
  }
});

test('shotAt, layersAt, and flash detection match original timeline rules', () => {
  assert.equal(shotAt(0).id, 1);
  assert.equal(shotAt(FLASH_AT).id, 2);
  assert.equal(shotAt(1450).light, 'golden');

  const xfadeLayers = layersAt(1134); // shot 9 has XFADE = 6
  assert.equal(xfadeLayers.length, 2);
  assert.equal(xfadeLayers[0].id, 8);
  assert.equal(xfadeLayers[1].id, 9);

  const flashInfo = getFrameTelemetry(FLASH_AT);
  assert.equal(flashInfo.isFlash, true);
  assert.equal(getFrameTelemetry(FLASH_AT + 4).isFlash, false);
});

test('evaluateScriptPace validates the Indonesian bridge script near target pacing', () => {
  assert.equal(countWords('  satu   dua\ntiga  '), 3);
  const pace = evaluateScriptPace(DEFAULT_SCRIPT_BEATS);
  assert.ok(pace.wordCount > 150 && pace.wordCount < 220, `unexpected word count: ${pace.wordCount}`);
  assert.ok(pace.estSeconds >= 50 && pace.estSeconds <= 72, `expected 50-72s, got ${pace.estSeconds}s`);
  assert.equal(pace.status, 'ideal');
  assert.equal(pace.beatChecks.hasHook, true);
  assert.equal(pace.beatChecks.hasPivot, true);
  assert.equal(pace.beatChecks.hasAnalogy, true);
  assert.equal(pace.beatChecks.hasDeadpan, true);
});

test('expressions list contains all 14 toon.ts expressions', () => {
  assert.equal(EXPRESSIONS.length, 14);
  assert.ok(EXPRESSIONS.includes('neutral'));
  assert.ok(EXPRESSIONS.includes('whistle'));
  assert.ok(EXPRESSIONS.includes('dazed'));
  assert.ok(EXPRESSIONS.includes('lick'));
});

test('buildShotsJson and buildScriptMarkdown output valid Indonesian export payloads', () => {
  const exported = buildShotsJson();
  assert.equal(exported.fps, FPS);
  assert.equal(exported.totalFrames, TOTAL);
  assert.equal(exported.language, 'id-ID');
  assert.equal(exported.shots.length, 15);
  assert.equal(exported.resolution.final2K, '1440x2560');

  const md = buildScriptMarkdown('Jembatan Uji', 'Sumber fakta sejarah.', DEFAULT_SCRIPT_BEATS);
  assert.ok(md.includes('# "Jembatan Uji"'));
  assert.ok(md.includes('## 01. Hook (Pembuka)'));
  assert.ok(md.includes('Sumber fakta sejarah.'));
});

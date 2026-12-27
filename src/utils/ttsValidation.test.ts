import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TTS_LANGUAGE,
  DEFAULT_TTS_MODEL,
  DEFAULT_TTS_VOICE,
  MAX_TTS_STYLE_LENGTH,
  MAX_TTS_TEXT_LENGTH,
  getWavDurationSeconds,
  sanitizeTtsErrorMessage,
  validateTtsRequest,
} from './ttsValidation.ts';

function buildMinimalWavHeader(sampleRate: number, channels: number, bitsPerSample: number, dataBytes: number): Uint8Array {
  const bytes = new Uint8Array(44);
  const view = new DataView(bytes.buffer);
  const writeAscii = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) bytes[offset + i] = s.charCodeAt(i);
  };
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);
  return bytes;
}

test('validateTtsRequest applies safe defaults for valid minimal text payload', () => {
  const res = validateTtsRequest({ text: '  Sebuah jembatan runtuh pada 1831.  ' });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.value.text, 'Sebuah jembatan runtuh pada 1831.');
    assert.equal(res.value.model, DEFAULT_TTS_MODEL);
    assert.equal(res.value.voice, DEFAULT_TTS_VOICE);
    assert.equal(res.value.language, DEFAULT_TTS_LANGUAGE);
    assert.equal(res.value.language, 'id-ID');
    assert.equal(res.value.style, '');
  }
});

test('validateTtsRequest rejects empty text, oversized text, and non-object bodies', () => {
  assert.equal(validateTtsRequest(null).ok, false);
  assert.equal(validateTtsRequest([]).ok, false);
  assert.equal(validateTtsRequest({ text: '   ' }).ok, false);
  assert.equal(validateTtsRequest({ text: 'a'.repeat(MAX_TTS_TEXT_LENGTH + 1) }).ok, false);
});

test('validateTtsRequest rejects unsupported voice, model, language, and oversized style', () => {
  assert.equal(validateTtsRequest({ text: 'Hi', voice: 'InvalidVoice' }).ok, false);
  assert.equal(validateTtsRequest({ text: 'Hi', model: 'legacy-tts' }).ok, false);
  assert.equal(validateTtsRequest({ text: 'Hi', language: 'xx-YY' }).ok, false);
  assert.equal(
    validateTtsRequest({ text: 'Hi', style: 'x'.repeat(MAX_TTS_STYLE_LENGTH + 1) }).ok,
    false,
  );
});

test('getWavDurationSeconds calculates duration for 24kHz mono 16-bit WAV', () => {
  // 24000 Hz * 1 ch * 2 bytes = 48000 bytes/s -> 120000 bytes = 2.5 s
  const header = buildMinimalWavHeader(24000, 1, 16, 120000);
  assert.equal(getWavDurationSeconds(header), 2.5);
  assert.equal(getWavDurationSeconds(new Uint8Array([1, 2, 3])), null);
});

test('sanitizeTtsErrorMessage maps upstream failures without leaking raw details', () => {
  const keyErr = sanitizeTtsErrorMessage(new Error('API_KEY_INVALID: AIzaSySECRET'));
  assert.equal(keyErr.status, 401);
  assert.equal(keyErr.message.includes('AIza'), false);

  const quotaErr = sanitizeTtsErrorMessage(new Error('429 RESOURCE_EXHAUSTED'));
  assert.equal(quotaErr.status, 429);

  const unknownErr = sanitizeTtsErrorMessage(new Error('Internal stack trace line 99'));
  assert.equal(unknownErr.status, 500);
  assert.equal(unknownErr.message.includes('stack trace'), false);
});

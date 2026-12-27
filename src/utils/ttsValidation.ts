export const TTS_MODELS = [
  {
    id: 'gemini-3.8-flash-lite-tts',
    label: 'Flash Lite TTS',
    description: 'Cepat, stabil untuk narator tunggal (direkomendasikan)',
  },
  {
    id: 'gemini-3.8-flash-tts',
    label: 'Flash TTS',
    description: 'Ekspresif untuk arahan suara dan nuansa dramatis',
  },
] as const;

export const TTS_VOICES = [
  { id: 'Charon', label: 'Charon', note: 'Narator pria dalam & mantap' },
  { id: 'Fenrir', label: 'Fenrir', note: 'Tegas & berwibawa' },
  { id: 'Puck', label: 'Puck', note: 'Ceria & ekspresif' },
  { id: 'Kore', label: 'Kore', note: 'Jernih & seimbang' },
  { id: 'Zephyr', label: 'Zephyr', note: 'Cerah & hangat' },
] as const;

export const TTS_LANGUAGES = [
  { id: 'id-ID', label: 'Bahasa Indonesia' },
  { id: 'en-US', label: 'English (US)' },
  { id: 'en-GB', label: 'English (UK)' },
] as const;

export type TtsModelId = (typeof TTS_MODELS)[number]['id'];
export type TtsVoiceId = (typeof TTS_VOICES)[number]['id'];
export type TtsLanguageId = (typeof TTS_LANGUAGES)[number]['id'];

export const MAX_TTS_TEXT_LENGTH = 5000;
export const MAX_TTS_STYLE_LENGTH = 400;

export const DEFAULT_TTS_MODEL: TtsModelId = 'gemini-3.8-flash-lite-tts';
export const DEFAULT_TTS_VOICE: TtsVoiceId = 'Charon';
export const DEFAULT_TTS_LANGUAGE: TtsLanguageId = 'id-ID';
export const DEFAULT_TTS_STYLE =
  'Narator dokumenter Bahasa Indonesia yang tegas, jernih, bertempo cepat dan konstan (~2.9 kata/detik), artikulasi rapi, jeda minimal.';

const ALLOWED_MODELS = new Set<string>(TTS_MODELS.map((m) => m.id));
const ALLOWED_VOICES = new Set<string>(TTS_VOICES.map((v) => v.id));
const ALLOWED_LANGUAGES = new Set<string>(TTS_LANGUAGES.map((l) => l.id));

export interface ValidatedTtsRequest {
  text: string;
  voice: TtsVoiceId;
  model: TtsModelId;
  language: TtsLanguageId;
  style: string;
}

export type TtsValidationResult =
  | { ok: true; value: ValidatedTtsRequest }
  | { ok: false; error: string };

export function validateTtsRequest(input: unknown): TtsValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Format permintaan tidak valid. Gunakan objek JSON.' };
  }

  const record = input as Record<string, unknown>;
  const rawText = typeof record.text === 'string' ? record.text.trim() : '';
  if (!rawText) {
    return { ok: false, error: 'Masukkan teks narasi terlebih dahulu sebelum membuat audio.' };
  }
  if (rawText.length > MAX_TTS_TEXT_LENGTH) {
    return {
      ok: false,
      error: `Teks narasi terlalu panjang (${rawText.length} karakter). Maksimal ${MAX_TTS_TEXT_LENGTH} karakter.`,
    };
  }

  const rawModel =
    record.model === undefined || record.model === ''
      ? DEFAULT_TTS_MODEL
      : typeof record.model === 'string'
        ? record.model.trim()
        : '';
  if (!ALLOWED_MODELS.has(rawModel)) {
    return { ok: false, error: 'Model suara yang dipilih tidak didukung.' };
  }

  const rawVoice =
    record.voice === undefined || record.voice === ''
      ? DEFAULT_TTS_VOICE
      : typeof record.voice === 'string'
        ? record.voice.trim()
        : '';
  if (!ALLOWED_VOICES.has(rawVoice)) {
    return { ok: false, error: 'Pilihan suara yang dipilih tidak didukung.' };
  }

  const rawLanguage =
    record.language === undefined || record.language === ''
      ? DEFAULT_TTS_LANGUAGE
      : typeof record.language === 'string'
        ? record.language.trim()
        : '';
  if (!ALLOWED_LANGUAGES.has(rawLanguage)) {
    return { ok: false, error: 'Pilihan bahasa tidak didukung.' };
  }

  const rawStyle = typeof record.style === 'string' ? record.style.trim() : '';
  if (rawStyle.length > MAX_TTS_STYLE_LENGTH) {
    return {
      ok: false,
      error: `Gaya penyampaian terlalu panjang. Maksimal ${MAX_TTS_STYLE_LENGTH} karakter.`,
    };
  }

  return {
    ok: true,
    value: {
      text: rawText,
      model: rawModel as TtsModelId,
      voice: rawVoice as TtsVoiceId,
      language: rawLanguage as TtsLanguageId,
      style: rawStyle,
    },
  };
}

/**
 * Computes approximate duration in seconds from a RIFF/WAV byte array.
 * Returns null if the buffer is not a standard PCM WAV header.
 */
export function getWavDurationSeconds(bytes: Uint8Array): number | null {
  if (bytes.byteLength < 44) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Check "RIFF" (0x52494646) and "WAVE" (0x57415645)
  const riff =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  const wave =
    bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45;
  if (!riff || !wave) return null;

  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;

  while (offset + 8 <= bytes.byteLength) {
    const chunkId =
      String.fromCharCode(bytes[offset]) +
      String.fromCharCode(bytes[offset + 1]) +
      String.fromCharCode(bytes[offset + 2]) +
      String.fromCharCode(bytes[offset + 3]);
    const chunkSize = view.getUint32(offset + 4, true);

    if (chunkId === 'fmt ' && offset + 8 + 12 <= bytes.byteLength) {
      byteRate = view.getUint32(offset + 8 + 8, true);
    } else if (chunkId === 'data') {
      dataSize = chunkSize > 0 ? chunkSize : bytes.byteLength - (offset + 8);
      break;
    }

    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (byteRate <= 0 || dataSize <= 0) return null;
  return Math.round((dataSize / byteRate) * 10) / 10;
}

export function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function sanitizeTtsErrorMessage(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('unauthorized') ||
    lower.includes('401')
  ) {
    return {
      status: 401,
      message: 'GEMINI_API_KEY ditolak. Periksa atau perbarui kunci di Settings > Secrets, lalu coba lagi.',
    };
  }

  if (lower.includes('permission') || lower.includes('forbidden') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'Kunci API ini tidak memiliki izin pembuatan suara. Periksa Settings > Secrets atau akses paket API.',
    };
  }

  if (lower.includes('quota') || lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'Kuota atau batas kecepatan pembuatan suara tercapai. Tunggu sebentar lalu coba lagi.',
    };
  }

  if (lower.includes('not found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'Model suara yang dipilih tidak tersedia pada endpoint ini. Coba ganti ke Flash Lite TTS.',
    };
  }

  if (lower.includes('timeout') || lower.includes('econnreset') || lower.includes('fetch failed')) {
    return {
      status: 502,
      message: 'Tidak dapat terhubung ke layanan suara saat ini. Silakan coba lagi sebentar.',
    };
  }

  return {
    status: 500,
    message: 'Pembuatan suara gagal. Pastikan GEMINI_API_KEY sudah benar di Settings > Secrets lalu coba lagi.',
  };
}

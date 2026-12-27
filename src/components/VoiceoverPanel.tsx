import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Download, Loader2, Volume2 } from 'lucide-react';
import type { ScriptBeat } from '../engine/bridge/rules';
import {
  DEFAULT_TTS_LANGUAGE,
  DEFAULT_TTS_MODEL,
  DEFAULT_TTS_STYLE,
  DEFAULT_TTS_VOICE,
  MAX_TTS_STYLE_LENGTH,
  MAX_TTS_TEXT_LENGTH,
  TTS_LANGUAGES,
  TTS_MODELS,
  TTS_VOICES,
  decodeBase64ToBytes,
  getWavDurationSeconds,
  type TtsLanguageId,
  type TtsModelId,
  type TtsVoiceId,
} from '../utils/ttsValidation';

type SourceMode = 'full' | 'beat' | 'custom';

interface GeneratedAudio {
  url: string;
  mimeType: string;
  voice: string;
  model: string;
  language: string;
  durationSec: number | null;
  sizeKb: number;
  sourceLabel: string;
  isFullScript: boolean;
}

interface VoiceoverPanelProps {
  beats: ScriptBeat[];
}

export function VoiceoverPanel({ beats }: VoiceoverPanelProps) {
  const [sourceMode, setSourceMode] = useState<SourceMode>('full');
  const [selectedBeatKey, setSelectedBeatKey] = useState<ScriptBeat['key']>(beats[0]?.key ?? 'hook');
  const [customText, setCustomText] = useState(
    'Pada tahun 1831, tujuh puluh empat tentara merobohkan sebuah jembatan besi hanya karena melangkah seirama.',
  );
  const [voice, setVoice] = useState<TtsVoiceId>(DEFAULT_TTS_VOICE);
  const [model, setModel] = useState<TtsModelId>(DEFAULT_TTS_MODEL);
  const [language, setLanguage] = useState<TtsLanguageId>(DEFAULT_TTS_LANGUAGE);
  const [style, setStyle] = useState(DEFAULT_TTS_STYLE);

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audio, setAudio] = useState<GeneratedAudio | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };
  }, []);

  const activeText = useMemo(() => {
    if (sourceMode === 'full') {
      return beats
        .map((b) => b.text.trim())
        .filter(Boolean)
        .join(' ');
    }
    if (sourceMode === 'beat') {
      return beats.find((b) => b.key === selectedBeatKey)?.text.trim() ?? '';
    }
    return customText.trim();
  }, [sourceMode, beats, selectedBeatKey, customText]);

  const activeWordCount = useMemo(
    () => (activeText ? activeText.split(/\s+/).filter(Boolean).length : 0),
    [activeText],
  );

  const sourceLabel = useMemo(() => {
    if (sourceMode === 'full') return 'Naskah lengkap (8 beat)';
    if (sourceMode === 'beat') {
      return beats.find((b) => b.key === selectedBeatKey)?.title ?? 'Beat terpilih';
    }
    return 'Narasi kustom';
  }, [sourceMode, beats, selectedBeatKey]);

  const isTooLong = activeText.length > MAX_TTS_TEXT_LENGTH;
  const canGenerate = activeText.length > 0 && !isTooLong && !isGenerating;

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: activeText,
          voice,
          model,
          language,
          style,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        audioBase64?: string;
        mimeType?: string;
        voice?: string;
        model?: string;
        language?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.audioBase64) {
        setError(payload?.error || 'Gagal membuat voiceover. Silakan coba lagi.');
        return;
      }

      const bytes = decodeBase64ToBytes(payload.audioBase64);
      const mimeType = payload.mimeType || 'audio/wav';
      const buffer = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(buffer).set(bytes);
      const blob = new Blob([buffer], { type: mimeType });
      const nextUrl = URL.createObjectURL(blob);

      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
      activeUrlRef.current = nextUrl;

      setAudio({
        url: nextUrl,
        mimeType,
        voice: payload.voice || voice,
        model: payload.model || model,
        language: payload.language || language,
        durationSec: getWavDurationSeconds(bytes),
        sizeKb: Math.max(1, Math.round(bytes.byteLength / 1024)),
        sourceLabel,
        isFullScript: sourceMode === 'full',
      });
    } catch {
      setError('Terjadi gangguan jaringan saat menghubungi server suara. Silakan coba lagi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!audio) return;
    const link = document.createElement('a');
    link.href = audio.url;
    link.download = sourceMode === 'full' ? 'voice.wav' : `voice-${sourceMode}.wav`;
    link.click();
  };

  return (
    <section
      aria-label="Generator Voiceover Bahasa Indonesia"
      className="rounded-lg border border-white/10 bg-[#14171d] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Generator Voiceover (<span className="font-mono text-sm text-amber-300">voice.wav</span>)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Buat narasi WAV 24 kHz berbahasa Indonesia langsung dari naskah untuk proses penyelarasan animasi.
            </p>
          </div>
        </div>
        <div className="flex items-center rounded-md border border-white/10 bg-[#0e1014] p-0.5 text-xs">
          {(
            [
              { id: 'full', label: 'Naskah Lengkap' },
              { id: 'beat', label: 'Satu Beat' },
              { id: 'custom', label: 'Teks Kustom' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSourceMode(tab.id)}
              className={`rounded px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                sourceMode === tab.id
                  ? 'bg-[#222732] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {sourceMode === 'beat' && (
        <div className="mt-4">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
            Pilih Beat
            <select
              value={selectedBeatKey}
              onChange={(e) => setSelectedBeatKey(e.target.value as ScriptBeat['key'])}
              className="rounded-md border border-white/10 bg-[#0e1014] px-3 py-2 text-xs text-slate-100 focus:border-amber-400/60 focus:outline-none"
            >
              {beats.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {sourceMode === 'custom' && (
        <div className="mt-4">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
            Teks Narasi Kustom
            <textarea
              rows={3}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Tulis atau tempel kalimat narasi Bahasa Indonesia..."
              className="rounded-md border border-white/10 bg-[#0e1014] px-3 py-2 text-xs leading-relaxed text-slate-100 focus:border-amber-400/60 focus:outline-none"
            />
          </label>
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
          Suara
          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value as TtsVoiceId)}
            className="rounded-md border border-white/10 bg-[#0e1014] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-400/60 focus:outline-none"
          >
            {TTS_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} — {v.note}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
          Model
          <select
            value={model}
            onChange={(e) => setModel(e.target.value as TtsModelId)}
            className="rounded-md border border-white/10 bg-[#0e1014] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-400/60 focus:outline-none"
          >
            {TTS_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
          Bahasa
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as TtsLanguageId)}
            className="rounded-md border border-white/10 bg-[#0e1014] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-400/60 focus:outline-none"
          >
            {TTS_LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="mt-3 flex flex-col gap-1.5 text-xs font-medium text-slate-400">
        Gaya Penyampaian
        <input
          type="text"
          maxLength={MAX_TTS_STYLE_LENGTH}
          value={style}
          onChange={(e) => setStyle(e.target.value)}
          placeholder="Arahan nada, tempo, dan artikulasi suara..."
          className="rounded-md border border-white/10 bg-[#0e1014] px-3 py-2 text-xs text-slate-200 focus:border-amber-400/60 focus:outline-none"
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <div className="font-mono text-[11px] text-slate-400">
          <span>{activeWordCount} kata</span>
          <span className="mx-2 text-slate-600">·</span>
          <span className={isTooLong ? 'text-rose-300' : 'text-slate-400'}>
            {activeText.length}/{MAX_TTS_TEXT_LENGTH} karakter
          </span>
        </div>

        <button
          type="button"
          disabled={!canGenerate}
          onClick={handleGenerate}
          className="flex h-9 items-center gap-2 rounded-md bg-amber-500 px-4 text-xs font-semibold text-[#0e1014] transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Membuat Audio…
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              Buat Voiceover
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-950/30 px-3 py-2.5 text-xs leading-relaxed text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
          <span>{error}</span>
        </div>
      )}

      {audio && (
        <div className="mt-4 rounded-md border border-white/10 bg-[#0e1014] p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-slate-200">{audio.sourceLabel}</span>
            <span className="font-mono text-slate-400">
              {audio.voice} · {audio.language}
              {audio.durationSec !== null ? ` · ${audio.durationSec} dtk` : ''} · {audio.sizeKb} KB
            </span>
          </div>

          <audio controls src={audio.url} className="h-9 w-full [color-scheme:dark]" preload="metadata" />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              {audio.isFullScript && audio.durationSec !== null
                ? audio.durationSec >= 50 && audio.durationSec <= 72
                  ? 'Durasi sesuai target referensi (50–72 detik).'
                  : 'Sesuaikan panjang naskah atau tempo agar berada di rentang 50–72 detik.'
                : 'Siap disimpan untuk penyelarasan dan pratinjau animasi.'}
            </span>
            <button
              type="button"
              onClick={handleDownload}
              className="flex h-8 items-center gap-1.5 rounded-md border border-white/10 bg-[#1a1e26] px-3 text-xs font-medium text-slate-200 hover:bg-[#242a35] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh {sourceMode === 'full' ? 'voice.wav' : 'audio.wav'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

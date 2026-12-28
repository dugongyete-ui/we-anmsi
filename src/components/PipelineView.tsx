import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import {
  DEFAULT_SCRIPT_BEATS,
  INDONESIAN_WPS,
  buildScriptMarkdown,
  buildShotsJson,
  evaluateScriptPace,
} from '../engine/bridge/rules';
import type { ScriptBeat } from '../engine/bridge/rules';
import { PRODUCTION_COMMANDS } from '../data/docs';
import { VoiceoverPanel } from './VoiceoverPanel';
import { RenderedVideoCard } from './RenderedVideoCard';

const SCRIPT_STORAGE_KEY = 'cas_script_draft_id_v1';
const DEFAULT_TITLE = 'Jembatan yang Runtuh karena Lagu';
const DEFAULT_FACTS =
  'Jembatan Gantung Broughton, Salford, 12 April 1831; 74 tentara Korps Senapan ke-60 berbaris empat sejajar; satu baut tempa cacat patah; jatuh setinggi 5 m ke sungai sedalam ~0,6 m; Angkatan Darat Inggris mengeluarkan aturan wajib pecah langkah saat menyeberangi jembatan.';

export function PipelineView() {
  const [title, setTitle] = useState(() => {
    try {
      const raw = localStorage.getItem(SCRIPT_STORAGE_KEY);
      return raw ? (JSON.parse(raw).title as string) || DEFAULT_TITLE : DEFAULT_TITLE;
    } catch {
      return DEFAULT_TITLE;
    }
  });
  const [facts, setFacts] = useState(() => {
    try {
      const raw = localStorage.getItem(SCRIPT_STORAGE_KEY);
      return raw ? (JSON.parse(raw).facts as string) || DEFAULT_FACTS : DEFAULT_FACTS;
    } catch {
      return DEFAULT_FACTS;
    }
  });
  const [beats, setBeats] = useState<ScriptBeat[]>(() => {
    try {
      const raw = localStorage.getItem(SCRIPT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw).beats as ScriptBeat[];
        if (Array.isArray(parsed) && parsed.length === DEFAULT_SCRIPT_BEATS.length) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_SCRIPT_BEATS;
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SCRIPT_STORAGE_KEY, JSON.stringify({ title, facts, beats }));
    } catch {
      // ignore storage errors
    }
  }, [title, facts, beats]);

  const pace = useMemo(() => evaluateScriptPace(beats), [beats]);

  const updateBeat = (key: ScriptBeat['key'], text: string) => {
    setBeats((prev) => prev.map((b) => (b.key === key ? { ...b, text } : b)));
  };

  const resetDraft = () => {
    setTitle(DEFAULT_TITLE);
    setFacts(DEFAULT_FACTS);
    setBeats(DEFAULT_SCRIPT_BEATS);
  };

  const downloadFile = (name: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCommand = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[1380px] gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:px-8">
      {/* Left: 8-Beat Script Editor */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4 lg:flex-nowrap">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold text-white">Naskah & Pipeline Produksi</h1>
            <p className="mt-1 text-sm text-slate-400">
              Mengikuti formula resmi 8-beat dalam Bahasa Indonesia (target 55–70 detik, ~{INDONESIAN_WPS} kata/detik).
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={resetDraft}
              className="flex h-9 items-center gap-1.5 rounded-md border border-white/10 bg-[#181c23] px-3 text-xs font-medium text-slate-300 hover:bg-[#222732] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Muat Contoh Jembatan
            </button>
            <button
              type="button"
              onClick={() => downloadFile('SCRIPT.md', buildScriptMarkdown(title, facts, beats), 'text/markdown')}
              className="flex h-9 items-center gap-1.5 rounded-md bg-amber-500 px-3.5 text-xs font-semibold text-[#0e1014] hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor SCRIPT.md
            </button>
          </div>
        </div>

        <RenderedVideoCard />

        <div className="grid gap-4 rounded-lg border border-white/10 bg-[#14171d] p-5">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
            Judul Video Pendek
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-md border border-white/10 bg-[#0e1014] px-3 py-2 text-sm text-white focus:border-amber-400/60 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-400">
            Fakta Sejarah / Sains Terverifikasi & Sumber
            <textarea
              rows={2}
              value={facts}
              onChange={(e) => setFacts(e.target.value)}
              className="rounded-md border border-white/10 bg-[#0e1014] px-3 py-2 text-xs leading-relaxed text-slate-200 focus:border-amber-400/60 focus:outline-none"
            />
          </label>
        </div>

        <VoiceoverPanel beats={beats} />

        <div className="space-y-3">
          {beats.map((beat) => (
            <div key={beat.key} className="rounded-lg border border-white/10 bg-[#14171d] p-4">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor={`beat-${beat.key}`} className="font-display text-sm font-semibold text-white">
                  {beat.title}
                </label>
                <span className="font-mono text-[11px] text-slate-500">Target {beat.targetWords}</span>
              </div>
              <p className="mb-2 text-xs text-slate-400">{beat.guidance}</p>
              <textarea
                id={`beat-${beat.key}`}
                rows={beat.key === 'escalation' || beat.key === 'explanation' ? 4 : 2}
                value={beat.text}
                onChange={(e) => updateBeat(beat.key, e.target.value)}
                className="w-full rounded-md border border-white/10 bg-[#0e1014] px-3 py-2 text-sm leading-relaxed text-slate-100 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Right: Pace Check & Original CLI Pipeline */}
      <aside className="flex flex-col gap-5">
        <div className="rounded-lg border border-white/10 bg-[#14171d] p-5">
          <h2 className="font-display text-base font-semibold text-white">Cek Tempo & Formula</h2>
          <dl className="mt-4 grid grid-cols-3 gap-3 border-b border-white/10 pb-4">
            <div>
              <dt className="text-[11px] text-slate-500">Kata</dt>
              <dd className="mt-0.5 font-mono text-lg font-medium text-white">{pace.wordCount}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Est. Durasi</dt>
              <dd className="mt-0.5 font-mono text-lg font-medium text-amber-300">{pace.estSeconds}s</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Frame (30p)</dt>
              <dd className="mt-0.5 font-mono text-lg font-medium text-white">{pace.estFrames}</dd>
            </div>
          </dl>

          <div className="mt-3 text-xs text-slate-300">
            Rentang durasi:{' '}
            <span className={pace.status === 'ideal' ? 'font-medium text-emerald-300' : 'font-medium text-amber-300'}>
              {pace.status === 'ideal'
                ? 'Sesuai target (50–72 dtk)'
                : pace.status === 'short'
                  ? 'Terlalu pendek — perluas eskalasi atau analogi'
                  : 'Terlalu panjang — padatkan kalimat di bawah 72 dtk'}
            </span>
          </div>

          <ul className="mt-4 space-y-2 text-xs">
            {[
              { ok: pace.beatChecks.hasHook, label: 'Panjang hook 8–20 kata' },
              { ok: pace.beatChecks.hasDeadpan, label: 'Kalimat datar ("Untungnya / Sialnya")' },
              { ok: pace.beatChecks.hasPivot, label: 'Kata poros ("Begini,")' },
              { ok: pace.beatChecks.hasAnalogy, label: 'Pemicu analogi sehari-hari' },
            ].map((chk) => (
              <li key={chk.label} className="flex items-center justify-between gap-2 text-slate-300">
                <span>{chk.label}</span>
                <span className={`font-mono ${chk.ok ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {chk.ok ? 'Lulus' : 'Cek'}
                </span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => downloadFile('shots.json', JSON.stringify(buildShotsJson(), null, 2), 'application/json')}
            className="mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#1a1e26] px-3 text-xs font-medium text-slate-200 hover:bg-[#242a35]"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh shots.json Jembatan
          </button>
        </div>

        {/* Original Repo Files & Commands */}
        <div className="rounded-lg border border-white/10 bg-[#14171d] p-5">
          <h2 className="font-display text-base font-semibold text-white">Perintah Produksi Lokal</h2>
          <p className="mt-1 text-xs text-slate-400">
            Seluruh skrip asli dari <span className="font-mono text-slate-300">templates/audio/</span> dan{' '}
            <span className="font-mono text-slate-300">templates/scripts/</span> sudah terpasang di root proyek.
          </p>

          <div className="mt-4 space-y-3">
            {PRODUCTION_COMMANDS.map((item) => (
              <div key={item.id} className="rounded-md border border-white/10 bg-[#0e1014] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-200">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => copyCommand(item.id, item.command)}
                    className="flex h-6 items-center gap-1 rounded px-2 text-[11px] text-slate-400 hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0"
                    aria-label={`Salin perintah: ${item.label}`}
                  >
                    {copiedId === item.id ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                    {copiedId === item.id ? 'Disalin' : 'Salin'}
                  </button>
                </div>
                <pre className="mt-1.5 overflow-x-auto font-mono text-[11px] text-amber-200/90">
                  <code>{item.command}</code>
                </pre>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

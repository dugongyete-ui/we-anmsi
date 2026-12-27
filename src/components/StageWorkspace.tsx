import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Pause,
  Play,
  Repeat,
  SkipBack,
} from 'lucide-react';
import { FLASH_AT, FPS, SHOTS, TOTAL, XFADE } from '../engine/bridge/story';
import { SHOT_META, buildShotsJson, formatTimecode, getFrameTelemetry } from '../engine/bridge/rules';
import { StageViewport } from './StageViewport';
import type { PostToggles, StageViewportHandle } from './StageViewport';

type Props = {
  frame: number;
  onFrameChange: (frame: number) => void;
  autostart?: boolean;
};

const DEFAULT_POST: PostToggles = {
  ink: true,
  lens: true,
  pre: true,
  bloom: true,
  grade: true,
  grain: false, // Official SKILL.md rule: grain OFF by default
};

const POST_LABELS: { key: keyof PostToggles; label: string; note: string }[] = [
  { key: 'ink', label: 'InkPass', note: '#030303 · 5,1→3,3 px' },
  { key: 'pre', label: 'Lens Pre', note: 'Pre-pass cakram 16-tap' },
  { key: 'lens', label: 'Lens DOF', note: 'Thin lens 64+32-tap' },
  { key: 'bloom', label: 'Bloom', note: 'Emisif HDR thr 1,0' },
  { key: 'grade', label: 'Grade', note: 'Kurva-S + tint warna' },
  { key: 'grain', label: 'Grain', note: 'Default mati (4× ukuran)' },
];

export function StageWorkspace({ frame, onFrameChange, autostart = false }: Props) {
  const viewportRef = useRef<StageViewportHandle | null>(null);
  const [playing, setPlaying] = useState(autostart);
  const [speed, setSpeed] = useState(1);
  const [loopShot, setLoopShot] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [lightOverride, setLightOverride] = useState<'auto' | 'day' | 'golden'>('auto');
  const [post, setPost] = useState<PostToggles>(DEFAULT_POST);
  const [engineInfo, setEngineInfo] = useState<{ isSoftwareGl: boolean; ready: boolean; error: string | null }>({
    isSoftwareGl: false,
    ready: false,
    error: null,
  });

  const telemetry = useMemo(() => getFrameTelemetry(frame), [frame]);
  const activeShot = telemetry.shot;
  const activeMeta = telemetry.meta;

  // Keyboard controls: Space = play/pause, Arrows = step frame, H = toggle dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        onFrameChange(Math.min(TOTAL - 1, frame + (e.shiftKey ? 10 : 1)));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        onFrameChange(Math.max(0, frame - (e.shiftKey ? 10 : 1)));
      } else if (e.key === 'h' || e.key === 'H') {
        setDockOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [frame, onFrameChange]);

  const handleExportPng = () => {
    const dataUrl = viewportRef.current?.exportPng();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `bridge-shot${String(activeShot.id).padStart(2, '0')}-f${String(frame).padStart(4, '0')}.png`;
    a.click();
  };

  const handleExportShots = () => {
    const json = JSON.stringify(buildShotsJson(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shots.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const togglePost = (key: keyof PostToggles) => {
    setPost((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const jumpShot = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(SHOTS.length - 1, activeShot.id - 1 + delta));
    setPlaying(false);
    onFrameChange(SHOTS[nextIdx].a);
  };

  const effectiveLight = lightOverride === 'auto' ? activeShot.light : lightOverride;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-3 px-4 py-3 lg:flex-none lg:h-[calc(100vh-57px)] lg:overflow-hidden lg:px-6">
      {/* Main Split: 9:16 Stage + Engine Inspector */}
      <div className="grid min-h-0 flex-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Vertical 9:16 Preview Stage */}
        <section className="flex min-h-0 flex-col items-center justify-center rounded-lg border border-white/10 bg-[#12151b] p-3">
          <div className="flex h-full w-full flex-col items-center justify-center gap-2">
            <div className="flex w-full max-w-[340px] items-center justify-between gap-3 text-xs text-slate-400">
              <span className="truncate font-medium text-slate-200">
                Shot {activeShot.id} · {activeMeta?.label ?? 'Adegan'}
              </span>
              <span className="font-mono whitespace-nowrap shrink-0">
                {effectiveLight === 'golden' ? 'Senja' : 'Siang'} · {activeShot.crowd}
              </span>
            </div>

            <div className="min-h-0 flex-1 max-w-full">
              <StageViewport
                ref={viewportRef}
                frame={frame}
                playing={playing}
                speed={speed}
                loopShot={loopShot}
                post={post}
                lightOverride={lightOverride}
                onFrameChange={onFrameChange}
                onStatusChange={setEngineInfo}
              />
            </div>

            <p className="max-w-[46ch] text-center text-xs leading-snug text-slate-400">
              “{activeMeta?.line}”
            </p>
          </div>
        </section>

        {/* Right Inspector Rail (independently scrollable on desktop) */}
        <aside className="flex min-h-0 flex-col gap-3 lg:overflow-y-auto lg:pr-1">
          {/* Active Shot Readout */}
          <div className="rounded-lg border border-white/10 bg-[#14171d] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-white">Shot Aktif</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => jumpShot(-1)}
                  disabled={activeShot.id === 1}
                  className="flex h-7 w-7 items-center justify-center rounded border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-35"
                  aria-label="Shot sebelumnya"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpShot(1)}
                  disabled={activeShot.id === SHOTS.length}
                  className="flex h-7 w-7 items-center justify-center rounded border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-35"
                  aria-label="Shot berikutnya"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 text-xs text-slate-400">
              <span>{activeMeta?.beat}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono">
                f{activeShot.a}–{activeShot.b} ({((activeShot.b - activeShot.a) / FPS).toFixed(1)}s)
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{activeMeta?.cameraNote}</p>

            {/* Engine Telemetry Grid */}
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-white/10 pt-3 text-xs">
              <div>
                <dt className="text-slate-500">FOV</dt>
                <dd className="font-mono text-slate-200">{telemetry.cam.fov.toFixed(1)}°</dd>
              </div>
              <div>
                <dt className="text-slate-500">Roll</dt>
                <dd className="font-mono text-slate-200">{((telemetry.cam.roll * 180) / Math.PI).toFixed(2)}°</dd>
              </div>
              <div>
                <dt className="text-slate-500">DOF cInf</dt>
                <dd className="font-mono text-slate-200">{telemetry.dof.cInf.toFixed(1)} px</dd>
              </div>
              <div>
                <dt className="text-slate-500">Jatuh Jembatan</dt>
                <dd className="font-mono text-slate-200">{(telemetry.bState.drop * 100).toFixed(0)}%</dd>
              </div>
              <div>
                <dt className="text-slate-500">Pantulan Dek</dt>
                <dd className="font-mono text-slate-200">{telemetry.bState.bounce.toFixed(2)} m</dd>
              </div>
              <div>
                <dt className="text-slate-500">Patah Baut</dt>
                <dd className="font-mono text-slate-200">{(telemetry.bState.snap * 100).toFixed(0)}%</dd>
              </div>
            </dl>
          </div>

          {/* Lighting Override */}
          <div className="rounded-lg border border-white/10 bg-[#14171d] p-4">
            <h2 className="font-display text-sm font-semibold text-white">Preset Cahaya</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Mengikuti story.ts tiap shot atau kunci Siang / Senja untuk mengecek bayangan.
            </p>
            <div className="mt-3 flex gap-1 rounded-md bg-[#0e1014] p-1">
              {(['auto', 'day', 'golden'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setLightOverride(mode)}
                  className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    lightOverride === mode
                      ? 'bg-[#252b36] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode === 'auto' ? 'Otomatis' : mode === 'day' ? 'Siang' : 'Senja'}
                </button>
              ))}
            </div>
          </div>

          {/* Post Chain Toggles */}
          <div className="rounded-lg border border-white/10 bg-[#14171d] p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-white">Pipeline Post</h2>
              <span className="font-mono text-[11px] text-slate-500">
                {engineInfo.isSoftwareGl ? 'Mode aman CPU' : 'GPU penuh'}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {POST_LABELS.map((item) => {
                const active = post[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => togglePost(item.key)}
                    aria-pressed={active}
                    className={`rounded-md border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-amber-400/55 bg-amber-400/10 text-amber-100'
                        : 'border-white/10 bg-[#1a1e26] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-medium whitespace-nowrap">{item.label}</div>
                    <div className="truncate text-[10px] opacity-75">{item.note}</div>
                  </button>
                );
              })}
            </div>
            {engineInfo.isSoftwareGl && (
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                WebGL perangkat lunak terdeteksi: blur multi-pass ink/DOF dilewati pada pratinjau langsung agar tetap responsif. Browser GPU penuh dan render Remotion lokal menjalankan semua pass.
              </p>
            )}
          </div>

          {/* Export Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportPng}
              className="flex h-10 items-center justify-center gap-1.5 rounded-md bg-amber-500 px-3 text-xs font-semibold text-[#0e1014] hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Simpan Frame PNG
            </button>
            <button
              type="button"
              onClick={handleExportShots}
              className="flex h-10 items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#181c23] px-3 text-xs font-medium text-slate-200 hover:bg-[#222732] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              shots.json
            </button>
          </div>

          {/* Shot Index */}
          <div className="rounded-lg border border-white/10 bg-[#14171d] p-4">
            <h2 className="font-display text-sm font-semibold text-white">Semua 15 Shot</h2>
            <div className="mt-2.5 max-h-[210px] space-y-1 overflow-y-auto pr-1">
              {SHOTS.map((s) => {
                const m = SHOT_META.find((item) => item.id === s.id);
                const selected = s.id === activeShot.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      onFrameChange(s.a);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                      selected
                        ? 'bg-amber-400/15 text-amber-200'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="truncate">
                      <span className="mr-1.5 font-mono text-[11px] opacity-70">{String(s.id).padStart(2, '0')}</span>
                      {m?.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap shrink-0">
                      {s.light === 'golden' ? 'Senja' : 'Siang'} · {s.a}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Collapsible Bottom Timeline & Transport Dock */}
      <section className="rounded-lg border border-white/10 bg-[#14171d]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onFrameChange(0);
              }}
              className="flex h-8 w-8 items-center justify-center rounded border border-white/10 text-slate-300 hover:bg-white/5"
              aria-label="Lompat ke frame 0"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex h-8 items-center gap-1.5 rounded bg-amber-500 px-3.5 text-xs font-semibold text-[#0e1014] hover:bg-amber-400 whitespace-nowrap shrink-0"
              aria-label={playing ? 'Jeda timeline' : 'Putar timeline'}
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Jeda' : 'Putar'}
            </button>
            <button
              type="button"
              onClick={() => setLoopShot((l) => !l)}
              aria-pressed={loopShot}
              className={`flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                loopShot
                  ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                  : 'border-white/10 text-slate-300 hover:bg-white/5'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              Ulang Shot
            </button>

            <div className="ml-2 flex items-center gap-1 rounded bg-[#0e1014] p-0.5">
              {[0.5, 1, 2].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeed(sp)}
                  className={`rounded px-2 py-1 font-mono text-[11px] whitespace-nowrap shrink-0 ${
                    speed === sp ? 'bg-[#252b36] text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono text-xs text-slate-200 whitespace-nowrap">
              {formatTimecode(frame)}
              <span className="mx-2 text-slate-600">·</span>
              F{String(frame).padStart(4, '0')} / {TOTAL}
            </span>
            <button
              type="button"
              onClick={() => setDockOpen((o) => !o)}
              className="flex h-7 items-center gap-1 rounded border border-white/10 px-2.5 text-xs text-slate-300 hover:bg-white/5 whitespace-nowrap shrink-0"
              aria-expanded={dockOpen}
            >
              {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              {dockOpen ? 'Sembunyikan Timeline' : 'Tampilkan Timeline'}
            </button>
          </div>
        </div>

        {dockOpen && (
          <div className="border-t border-white/10 px-4 pb-4 pt-3">
            {/* Proportional Shot Strip */}
            <div className="relative mb-2 flex h-7 w-full overflow-hidden rounded border border-white/10 bg-[#0e1014]">
              {SHOTS.map((s) => {
                const widthPct = ((s.b - s.a) / TOTAL) * 100;
                const active = s.id === activeShot.id;
                const isGolden = s.light === 'golden';
                const hasXfade = Boolean(XFADE[s.id]);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      onFrameChange(s.a);
                    }}
                    title={`Shot ${s.id}: ${SHOT_META[s.id - 1]?.label} (${s.a}–${s.b})`}
                    style={{ width: `${widthPct}%` }}
                    className={`relative flex h-full items-center justify-center border-r border-black/50 font-mono text-[10px] transition-opacity ${
                      isGolden
                        ? active
                          ? 'bg-amber-500/75 text-[#0e1014] font-semibold'
                          : 'bg-amber-500/25 text-amber-200/80 hover:bg-amber-500/40'
                        : active
                          ? 'bg-sky-400/75 text-[#0e1014] font-semibold'
                          : 'bg-sky-500/20 text-sky-100/75 hover:bg-sky-500/35'
                    }`}
                  >
                    {hasXfade && (
                      <span
                        className="absolute left-0 top-0 bottom-0 w-[2px] bg-white/60"
                        aria-hidden="true"
                      />
                    )}
                    {widthPct > 4 ? s.id : ''}
                  </button>
                );
              })}
              {/* Flash Marker at f130 */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-white"
                style={{ left: `${(FLASH_AT / TOTAL) * 100}%` }}
                title="Kilat putih 4 frame (f130)"
              />
              {/* Playhead */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-amber-300"
                style={{ left: `${(frame / (TOTAL - 1)) * 100}%` }}
              />
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="timeline-scrubber" className="sr-only">
                Geser frame timeline
              </label>
              <input
                id="timeline-scrubber"
                type="range"
                min={0}
                max={TOTAL - 1}
                value={frame}
                onChange={(e) => {
                  setPlaying(false);
                  onFrameChange(Number(e.target.value));
                }}
                className="studio-slider w-full"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>Shot siang (biru) · Shot senja (amber) · Garis putih = kilat/crossfade</span>
              <span>Spasi: Putar/Jeda · Panah: Geser · H: Timeline</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

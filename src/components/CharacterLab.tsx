import { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import {
  INK,
  KID,
  OFFICER,
  PARENT,
  Pen,
  bodyFront,
  bodySide,
  fxBurst,
  fxCreak,
  fxNote,
  fxPuff,
  fxRing,
  fxSign,
  fxSplash,
  fxStars,
  soldier,
  swingKid,
  townsfolk,
} from '../engine/bridge/toon';
import type { Expr, Outfit } from '../engine/bridge/toon';
import { EXPRESSIONS, EXPRESSION_LABELS } from '../engine/bridge/rules';

type CastKey = 'rifleman' | 'officer' | 'townsman' | 'townswoman' | 'kid' | 'parent' | 'swing';
type FrontMode = 'march' | 'stroll' | 'stand' | 'sit' | 'fall';
type SideMode = 'march' | 'stand' | 'swing' | 'push';

const CAST_OPTIONS: { key: CastKey; label: string; note: string }[] = [
  { key: 'rifleman', label: 'Prajurit', note: 'Korps Senapan ke-60, topi shako & senapan' },
  { key: 'officer', label: 'Perwira', note: 'Tubuh tegap, shako tinggi, selempang & pedang' },
  { key: 'townsman', label: 'Warga Pria', note: 'Varian topi tinggi & jas kota' },
  { key: 'townswoman', label: 'Warga Wanita', note: 'Varian bonnet & gaun cat' },
  { key: 'kid', label: 'Anak', note: 'Anak ayunan taman, topi & proporsi kecil' },
  { key: 'parent', label: 'Orang Tua', note: 'Pakaian kasual dewasa' },
  { key: 'swing', label: 'Anak Ayunan', note: 'Rig ayunan tali ganda (siluet aman)' },
];

function getOutfit(key: CastKey, variant: number): Outfit {
  switch (key) {
    case 'rifleman':
      return soldier(variant);
    case 'officer':
      return { ...OFFICER };
    case 'townsman':
      return townsfolk(variant * 2);
    case 'townswoman':
      return townsfolk(variant * 2 + 1);
    case 'kid':
    case 'swing':
      return { ...KID };
    case 'parent':
      return { ...PARENT };
  }
}

const FX_CARDS: { id: string; label: string; cw: number; ch: number; bg: string; draw: (p: Pen) => void }[] = [
  { id: 'note', label: 'Not Musik', cw: 240, ch: 260, bg: '#cfe3f2', draw: (p) => fxNote(p, 1, '#1f2a44') },
  { id: 'burst', label: 'Ledakan Patah', cw: 500, ch: 500, bg: '#263246', draw: (p) => fxBurst(p, 0.4, '#fff3b0', 10, 40, 210) },
  { id: 'splash', label: 'Cipratan Air', cw: 800, ch: 800, bg: '#4f8cdb', draw: (p) => fxSplash(p, 0.4) },
  { id: 'puff', label: 'Kepulan Debu', cw: 300, ch: 300, bg: '#706358', draw: (p) => fxPuff(p, 0.28) },
  { id: 'stars', label: 'Bintang Pusing', cw: 420, ch: 210, bg: '#2d3748', draw: (p) => fxStars(p, 0.25) },
  { id: 'creak', label: 'Garis Derit', cw: 300, ch: 300, bg: '#d8c5a8', draw: (p) => fxCreak(p, 0.35) },
  { id: 'ring', label: 'Riak Air', cw: 600, ch: 600, bg: '#167fb2', draw: (p) => fxRing(p, 0.55) },
  { id: 'sign', label: 'Papan Larangan', cw: 700, ch: 520, bg: '#b8d0ec', draw: (p) => fxSign(p) },
];

function FxTile({ label, cw, ch, bg, draw }: { label: string; cw: number; ch: number; bg: string; draw: (p: Pen) => void }) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, cv.width, cv.height);
    g.save();
    const pad = 10;
    const scale = Math.min((cv.width - pad * 2) / cw, (cv.height - pad * 2) / ch);
    g.translate((cv.width - cw * scale) / 2, (cv.height - ch * scale) / 2);
    g.scale(scale, scale);
    draw(new Pen(g));
    g.restore();
  }, [cw, ch, draw]);

  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-white/10 bg-[#14171d] p-3">
      <canvas
        ref={cvRef}
        width={180}
        height={136}
        className="h-[88px] w-full rounded"
        style={{ backgroundColor: bg }}
      />
      <span className="text-xs text-slate-300">{label}</span>
    </div>
  );
}

export function CharacterLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [castKey, setCastKey] = useState<CastKey>('rifleman');
  const [variant, setVariant] = useState(0);
  const [view, setView] = useState<'front' | 'side'>('front');
  const [frontMode, setFrontMode] = useState<FrontMode>('march');
  const [sideMode, setSideMode] = useState<SideMode>('march');
  const [expr, setExpr] = useState<Expr>('neutral');
  const [lightDeg, setLightDeg] = useState(-120);
  const [lighting, setLighting] = useState<'day' | 'golden'>('day');
  const [showGrid, setShowGrid] = useState(true);
  const [animating, setAnimating] = useState(true);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    let last = performance.now();
    let p = phase;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      p = (p + dt * 0.9) % 1;
      setPhase(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animating]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;

    const W = cv.width;
    const H = cv.height;
    g.clearRect(0, 0, W, H);

    // Painted sky backdrop matching LIGHTS day/golden horizons
    const bg = g.createLinearGradient(0, 0, 0, H);
    if (lighting === 'day') {
      bg.addColorStop(0, '#5e93d9');
      bg.addColorStop(0.68, '#b8d0ec');
      bg.addColorStop(0.7, '#d8c5a8');
      bg.addColorStop(1, '#c3ac8b');
    } else {
      bg.addColorStop(0, '#8a6f8a');
      bg.addColorStop(0.45, '#e8967c');
      bg.addColorStop(0.68, '#ffd08a');
      bg.addColorStop(0.7, '#b28f7d');
      bg.addColorStop(1, '#7c626d');
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    const outfit = getOutfit(castKey, variant);
    const lightRad = (lightDeg * Math.PI) / 180;
    const blink = phase > 0.86 && phase < 0.93 ? 1 : 0;

    // Optional 3.5 head-height proportion guide (characters.md)
    if (showGrid && castKey !== 'swing') {
      g.save();
      g.strokeStyle = 'rgba(36, 23, 38, 0.22)';
      g.lineWidth = 1.5;
      g.setLineDash([6, 6]);
      const ys = [
        { y: 975, label: 'Telapak (y=975)' },
        { y: 665, label: 'Pinggul (1,4 TK)' },
        { y: 420, label: 'Dagu' },
        { y: 200, label: 'Mahkota (3,5 TK)' },
      ];
      ys.forEach((line) => {
        const py = (line.y / 1050) * H;
        g.beginPath();
        g.moveTo(28, py);
        g.lineTo(W - 28, py);
        g.stroke();
        g.fillStyle = 'rgba(36, 23, 38, 0.72)';
        g.font = '500 12px "JetBrains Mono", monospace';
        g.fillText(line.label, 34, py - 6);
      });
      g.restore();
    }

    // Contact shadow ellipse
    if (castKey !== 'swing') {
      g.save();
      g.fillStyle = lighting === 'day' ? 'rgba(60, 56, 58, 0.34)' : 'rgba(65, 58, 86, 0.36)';
      g.beginPath();
      g.ellipse(W / 2, (975 / 1050) * H, 108, 16, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    g.save();
    if (castKey === 'swing') {
      const s = H / 2050;
      g.translate(W / 2 - 300 * s, 40 * s);
      g.scale(s, s);
      swingKid(new Pen(g), outfit, Math.sin(phase * Math.PI * 2) * 0.8, expr, lightRad, blink);
    } else {
      const s = H / 1050;
      g.translate(W / 2 - 300 * s, 0);
      g.scale(s, s);
      const pen = new Pen(g);
      if (view === 'front') {
        bodyFront(pen, outfit, {
          phase,
          expr,
          mode: frontMode,
          blink,
          light: lightRad,
          seed: variant + 1,
          facing: 0,
        });
      } else {
        bodySide(pen, outfit, {
          phase,
          expr,
          mode: sideMode,
          blink,
          light: lightRad,
          seed: variant + 1,
          pose: Math.sin(phase * Math.PI * 2) * 0.5 + 0.5,
        });
      }
    }
    g.restore();
  }, [castKey, variant, view, frontMode, sideMode, expr, lightDeg, lighting, showGrid, phase]);

  const exportCharacterPng = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    const url = cv.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `character-${castKey}-${expr}.png`;
    a.click();
  };

  return (
    <div className="mx-auto grid w-full max-w-[1380px] gap-6 px-4 py-6 lg:grid-cols-[minmax(0,480px)_1fr] lg:px-8">
      {/* Live Canvas Stage */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-xl font-semibold text-white">Lab Karakter</h1>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              toon.ts · 600×1000 · {INK}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnimating((v) => !v)}
              className="flex h-9 items-center gap-1.5 rounded-md border border-white/10 bg-[#181c23] px-3 text-xs font-medium text-slate-200 hover:bg-[#222732] whitespace-nowrap shrink-0"
              aria-label={animating ? 'Jeda animasi karakter' : 'Putar animasi karakter'}
            >
              {animating ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {animating ? 'Jeda' : 'Putar'}
            </button>
            <button
              type="button"
              onClick={exportCharacterPng}
              className="flex h-9 items-center gap-1.5 rounded-md border border-white/10 bg-[#181c23] px-3 text-xs font-medium text-slate-200 hover:bg-[#222732] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-white/10 bg-[#14171d]">
          <canvas
            ref={canvasRef}
            width={600}
            height={780}
            className="block h-auto w-full"
            aria-label={`Live cartoon character preview for ${castKey} with ${expr} expression`}
          />
        </div>
      </section>

      {/* Controls & FX Sprites */}
      <section className="flex flex-col gap-6">
        <div className="grid gap-5 rounded-lg border border-white/10 bg-[#14171d] p-5">
          {/* Cast */}
          <div>
            <label className="text-xs font-medium text-slate-400">Tipe Karakter</label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CAST_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setCastKey(opt.key)}
                  className={`rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    castKey === opt.key
                      ? 'border-amber-400/70 bg-amber-400/10 text-amber-200'
                      : 'border-white/10 bg-[#1a1e26] text-slate-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {CAST_OPTIONS.find((o) => o.key === castKey)?.note}
            </p>
          </div>

          {/* View, Mode, Backdrop, Variant */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <span className="text-xs font-medium text-slate-400">Sudut Kamera</span>
              <div className="mt-2 flex gap-1 rounded-md bg-[#0e1014] p-1">
                {(['front', 'side'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={castKey === 'swing'}
                    onClick={() => setView(v)}
                    className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 ${
                      view === v ? 'bg-[#252b36] text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {v === 'front' ? 'Depan' : 'Samping'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-400">Latar Cahaya</span>
              <div className="mt-2 flex gap-1 rounded-md bg-[#0e1014] p-1">
                {(['day', 'golden'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLighting(l)}
                    className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      lighting === l ? 'bg-[#252b36] text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {l === 'day' ? 'Siang' : 'Senja'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-400">Varian</span>
              <div className="mt-2 flex gap-1 rounded-md bg-[#0e1014] p-1">
                {[0, 1, 2, 3].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVariant(v)}
                    className={`flex-1 rounded py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                      variant === v ? 'bg-[#252b36] text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    #{v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pose Mode */}
          {castKey !== 'swing' && (
            <div>
              <span className="text-xs font-medium text-slate-400">Pose Aksi</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(view === 'front' ? (['march', 'stroll', 'stand', 'sit', 'fall'] as FrontMode[]) : (['march', 'stand', 'swing', 'push'] as SideMode[])).map((m) => {
                  const active = view === 'front' ? frontMode === m : sideMode === m;
                  const poseLabel: Record<string, string> = {
                    march: 'Berbaris',
                    stroll: 'Santai',
                    stand: 'Berdiri',
                    sit: 'Duduk',
                    fall: 'Jatuh',
                    swing: 'Berayun',
                    push: 'Mendorong',
                  };
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => (view === 'front' ? setFrontMode(m as FrontMode) : setSideMode(m as SideMode))}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-amber-400/70 bg-amber-400/10 text-amber-200'
                          : 'border-white/10 bg-[#1a1e26] text-slate-300 hover:text-white'
                      }`}
                    >
                      {poseLabel[m] ?? m}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* All 14 Expressions */}
          <div>
            <span className="text-xs font-medium text-slate-400">
              Ekspresi · {EXPRESSIONS.length} bawaan (tanpa blush, tanpa kilau mata)
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {EXPRESSIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setExpr(e)}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    expr === e
                      ? 'border-amber-400/70 bg-amber-400/10 text-amber-200'
                      : 'border-white/10 bg-[#1a1e26] text-slate-300 hover:text-white'
                  }`}
                >
                  {EXPRESSION_LABELS[e]}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Sudut Cahaya Utama</span>
                <span className="font-mono text-slate-200">{lightDeg}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={lightDeg}
                onChange={(e) => setLightDeg(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </label>

            <div className="flex items-end justify-between gap-3">
              <label className="flex flex-1 flex-col gap-2 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>Fase Siklus</span>
                  <span className="font-mono text-slate-200">{phase.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={phase}
                  onChange={(e) => {
                    setAnimating(false);
                    setPhase(Number(e.target.value));
                  }}
                  className="studio-slider w-full"
                />
              </label>

              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`h-8 rounded-md border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                  showGrid
                    ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                    : 'border-white/10 bg-[#1a1e26] text-slate-300'
                }`}
              >
                {showGrid ? 'Grid Aktif' : 'Grid Mati'}
              </button>
            </div>
          </div>
        </div>

        {/* FX Sprite Sheet */}
        <div>
          <h2 className="font-display text-base font-semibold text-white">Kartu Efek 2D (Layer NOINK)</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Digambar langsung dari helper efek toon.ts dan diletakkan di layer 3 agar tinta dunia tidak menggarisnya.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FX_CARDS.map((fx) => (
              <FxTile key={fx.id} label={fx.label} cw={fx.cw} ch={fx.ch} bg={fx.bg} draw={fx.draw} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Download, Film, Subtitles } from 'lucide-react';

const VIDEO_URL = '/renders/jembatan-runtuh-id.mp4';
const SRT_URL = '/renders/jembatan-runtuh-id.srt';
const DOWNLOAD_NAME = 'jembatan-runtuh-bahasa-indonesia.mp4';
const SRT_DOWNLOAD_NAME = 'jembatan-runtuh-bahasa-indonesia.srt';

export function RenderedVideoCard() {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [sizeMb, setSizeMb] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(VIDEO_URL, { method: 'HEAD' })
      .then((res) => {
        if (!active) return;
        if (res.ok && (res.headers.get('content-type') || '').includes('video/')) {
          setAvailable(true);
          const len = Number(res.headers.get('content-length') || 0);
          if (len > 1024) setSizeMb((len / (1024 * 1024)).toFixed(1));
        } else {
          setAvailable(false);
        }
      })
      .catch(() => {
        if (active) setAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (available === false) return null;

  return (
    <section
      aria-label="Hasil Render Animasi MP4"
      className="rounded-lg border border-amber-400/35 bg-[#14171d] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Film className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Hasil Render Video (<span className="font-mono text-sm text-amber-300">.mp4</span>)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              “Jembatan yang Runtuh karena Lagu” — animasi 3D bergerak dengan narasi Bahasa Indonesia & subtitle tertanam.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={SRT_URL}
            download={SRT_DOWNLOAD_NAME}
            className="flex h-9 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <Subtitles className="h-3.5 w-3.5 text-amber-300" />
            Unduh .srt
          </a>
          <a
            href={VIDEO_URL}
            download={DOWNLOAD_NAME}
            className="flex h-9 items-center gap-1.5 rounded-md bg-amber-500 px-4 text-xs font-semibold text-[#0e1014] hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh MP4
          </a>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[240px_minmax(0,1fr)] md:items-center">
        <div className="mx-auto w-full max-w-[240px] overflow-hidden rounded-md border border-white/10 bg-black">
          <video
            controls
            playsInline
            preload="metadata"
            poster="/renders/poster.jpg"
            src={VIDEO_URL}
            className="block aspect-[9/16] w-full bg-black [color-scheme:dark]"
          />
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
          <div>
            <dt className="text-slate-500">Resolusi & Rasio</dt>
            <dd className="mt-0.5 font-mono text-slate-100">540×960 (9:16)</dd>
          </div>
          <div>
            <dt className="text-slate-500">Durasi & Frame Rate</dt>
            <dd className="mt-0.5 font-mono text-slate-100">67,5 dtk · 30 fps (10 fps animasi)</dd>
          </div>
          <div>
            <dt className="text-slate-500">Narasi & Subtitle</dt>
            <dd className="mt-0.5 font-medium text-slate-100">Indonesia (Charon) + Subtitle</dd>
          </div>
          <div>
            <dt className="text-slate-500">Format & Ukuran</dt>
            <dd className="mt-0.5 font-mono text-slate-100">
              H.264 / AAC{sizeMb ? ` · ${sizeMb} MB` : ''}
            </dd>
          </div>
          <div className="col-span-2 border-t border-white/10 pt-3 text-slate-400">
            Seluruh 15 shot dirender sebagai 675 frame animasi 3D bergerak penuh (bukan gambar diam), lengkap dengan subtitle Bahasa Indonesia tertanam di video, file .srt terpisah, hentakan langkah mars, melodi latar, baut patah (f1038), cipratan sungai, dan palu papan larangan.
          </div>
        </dl>
      </div>
    </section>
  );
}

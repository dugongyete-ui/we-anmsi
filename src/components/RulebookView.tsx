import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { REFERENCE_FRAMES, REPO_DOCS } from '../data/docs';
import { CONSISTENCY_CHECKLIST } from '../engine/bridge/rules';

const CHECKLIST_STORAGE_KEY = 'cas_consistency_checklist_v1';

/** Pure-React safe markdown block renderer (zero raw HTML injection). */
function MarkdownDoc({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  const renderInline = (text: string, keyPrefix: string) => {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={`${keyPrefix}-${idx}`}
            className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-[12px] text-amber-200"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={`${keyPrefix}-${idx}`} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={`${keyPrefix}-${idx}`}>{part}</span>;
    });
  };

  // Skip YAML frontmatter
  if (lines[0]?.trim() === '---') {
    i = 1;
    while (i < lines.length && lines[i].trim() !== '---') i++;
    i++;
  }

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    // Code fence
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={`code-${i}`}
          className="my-3 overflow-x-auto rounded-md border border-white/10 bg-[#0b0d11] p-3.5 font-mono text-xs leading-relaxed text-slate-200"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const cls =
        level === 1
          ? 'mt-2 mb-3 font-display text-2xl font-semibold text-white'
          : level === 2
            ? 'mt-6 mb-2 border-b border-white/10 pb-1.5 font-display text-lg font-semibold text-white'
            : 'mt-4 mb-1.5 font-display text-sm font-semibold text-amber-200';
      blocks.push(
        <div key={`h-${i}`} className={cls}>
          {renderInline(text, `h-${i}`)}
        </div>,
      );
      i++;
      continue;
    }

    // Markdown table
    if (line.includes('|') && lines[i + 1]?.match(/^\|?[\s:|-]+\|/)) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-3 overflow-x-auto rounded-md border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#181c24] text-slate-300">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 font-medium">
                    {renderInline(h, `th-${i}-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-slate-300">
              {rows.map((row, ri) => (
                <tr key={ri} className="hover:bg-white/[0.02]">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 align-top">
                      {renderInline(cell, `td-${i}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Bullet / numbered lists
    if (line.match(/^\s*[-*]\s+/) || line.match(/^\s*\d+\.\s+/)) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].match(/^\s*[-*]\s+/) || lines[i].match(/^\s*\d+\.\s+/))
      ) {
        items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-4 text-sm leading-relaxed text-slate-300 list-disc">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `li-${i}-${idx}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Paragraph (strict heading check prevents #hex colors from looping infinitely)
    const startIdx = i;
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].match(/^\s*[-*]\s+/) &&
      !lines[i].match(/^\s*\d+\.\s+/)
    ) {
      para.push(lines[i].trim());
      i++;
    }
    if (i === startIdx) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={`p-${i}`} className="my-2 text-sm leading-relaxed text-slate-300 max-w-[76ch]">
        {renderInline(para.join(' '), `p-${i}`)}
      </p>,
    );
  }

  return <div>{blocks}</div>;
}

export function RulebookView() {
  const [subTab, setSubTab] = useState<'docs' | 'frames' | 'checklist'>('docs');
  const [docId, setDocId] = useState<string>('skill');
  const [zoomFrame, setZoomFrame] = useState<{ file: string; label: string } | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checked));
    } catch {
      // ignore storage errors
    }
  }, [checked]);

  const activeDoc = REPO_DOCS.find((d) => d.id === docId) ?? REPO_DOCS[0];
  const checkedCount = CONSISTENCY_CHECKLIST.filter((c) => checked[c.id]).length;
  const groups = ['Core', 'Reports', 'Templates'] as const;

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Panduan Resmi & Studi Gaya</h1>
          <p className="mt-1 text-sm text-slate-400">
            Dibundel langsung dari repositori resmi — SKILL.md, Style Bible, tujuh laporan terukur, dan frame referensi.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md bg-[#14171d] p-1 border border-white/10">
          {([
            { id: 'docs', label: 'Dokumentasi' },
            { id: 'frames', label: 'Frame Referensi' },
            { id: 'checklist', label: `Checklist (${checkedCount}/${CONSISTENCY_CHECKLIST.length})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === t.id ? 'bg-[#252b36] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'docs' && (
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav className="flex flex-col gap-4 rounded-lg border border-white/10 bg-[#14171d] p-4 h-fit">
            {groups.map((group) => (
              <div key={group}>
                <div className="mb-1.5 px-2 text-xs font-medium text-slate-500">{group}</div>
                <div className="space-y-0.5">
                  {REPO_DOCS.filter((d) => d.group === group).map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setDocId(doc.id)}
                      className={`w-full rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                        docId === doc.id
                          ? 'bg-amber-400/15 font-medium text-amber-200'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {doc.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <article className="min-w-0 rounded-lg border border-white/10 bg-[#14171d] p-6">
            <div className="mb-4 border-b border-white/10 pb-3 text-xs text-slate-400">
              <span className="font-mono text-amber-300">{activeDoc.path}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{activeDoc.summary}</span>
            </div>
            <MarkdownDoc content={activeDoc.content} />
          </article>
        </div>
      )}

      {subTab === 'frames' && (
        <section>
          <p className="mb-4 text-xs text-slate-400">
            Frame studi gaya dari <span className="font-mono text-slate-300">references/frames/</span> (540×960 vertikal). Gunakan hanya untuk acuan tampilan, cahaya, ketebalan tinta, dan komposisi — jangan menyalin naskah atau karakter.
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {REFERENCE_FRAMES.map((item) => (
              <button
                key={item.file}
                type="button"
                onClick={() => setZoomFrame(item)}
                className="group overflow-hidden rounded-lg border border-white/10 bg-[#14171d] text-left hover:border-amber-400/50 transition-colors"
              >
                <div className="aspect-[9/16] w-full overflow-hidden bg-[#0e1014]">
                  <img
                    src={`/references/frames/${item.file}`}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="px-2.5 py-2 font-mono text-[11px] text-slate-300 truncate">{item.label}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {subTab === 'checklist' && (
        <section className="rounded-lg border border-white/10 bg-[#14171d] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Checklist Konsistensi Pra-Render</h2>
              <p className="text-xs text-slate-400">
                Periksa setiap animasi baru terhadap target terukur sebelum ekspor video final 2K. Progres tersimpan otomatis.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setChecked({})}
              className="flex h-8 items-center gap-1.5 rounded border border-white/10 px-3 text-xs text-slate-300 hover:bg-white/5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Checklist
            </button>
          </div>

          <div className="divide-y divide-white/8">
            {CONSISTENCY_CHECKLIST.map((item) => {
              const isDone = Boolean(checked[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                  className="flex w-full items-center gap-3 py-3 text-left hover:bg-white/[0.02] transition-colors"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                      isDone
                        ? 'border-amber-400 bg-amber-500 text-[#0e1014]'
                        : 'border-white/20 bg-transparent text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm ${isDone ? 'text-slate-400 line-through' : 'text-slate-200'}`}>
                      {item.rule}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      <span>{item.area}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono">{item.target}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {zoomFrame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomFrame.label}
          onClick={() => setZoomFrame(null)}
        >
          <div
            className="relative max-h-[90vh] overflow-hidden rounded-lg border border-white/15 bg-[#14171d] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1">
              <span className="font-mono text-xs text-slate-200">{zoomFrame.label}</span>
              <button
                type="button"
                onClick={() => setZoomFrame(null)}
                className="flex h-7 w-7 items-center justify-center rounded border border-white/10 text-slate-300 hover:bg-white/10"
                aria-label="Tutup pratinjau frame referensi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={`/references/frames/${zoomFrame.file}`}
              alt={zoomFrame.label}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
}

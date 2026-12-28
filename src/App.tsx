/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { TOTAL } from './engine/bridge/story';
import { buildShotsJson } from './engine/bridge/rules';
import { StageWorkspace } from './components/StageWorkspace';
import { CharacterLab } from './components/CharacterLab';
import { RulebookView } from './components/RulebookView';
import { PipelineView } from './components/PipelineView';
import { StageViewport } from './components/StageViewport';

type Tab = 'stage' | 'characters' | 'rulebook' | 'pipeline';

const NAV_ITEMS: { id: Tab; label: string }[] = [
  { id: 'stage', label: 'Panggung' },
  { id: 'characters', label: 'Karakter' },
  { id: 'rulebook', label: 'Panduan' },
  { id: 'pipeline', label: 'Pipeline' },
];

function getInitialParams(): { tab: Tab; frame: number; autostart: boolean; render: boolean; width: number; height: number } {
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab');
  const tab: Tab =
    rawTab === 'characters' || rawTab === 'rulebook' || rawTab === 'pipeline' || rawTab === 'stage'
      ? rawTab
      : 'stage';
  const rawFrameParam = params.get('frame');
  const parsedFrame = rawFrameParam !== null ? Number(rawFrameParam) : 0;
  const frame = Number.isFinite(parsedFrame) ? Math.max(0, Math.min(TOTAL - 1, Math.round(parsedFrame))) : 0;
  const autostart = params.get('autostart') === '1';
  const render = params.get('render') === '1';
  const width = Math.max(270, Math.min(1080, Number(params.get('w')) || 540));
  const height = Math.max(480, Math.min(1920, Number(params.get('h')) || 960));
  return { tab, frame, autostart, render, width, height };
}

export default function App() {
  const initial = useState(getInitialParams)[0];
  const [tab, setTab] = useState<Tab>(initial.tab);
  const [frame, setFrame] = useState<number>(initial.frame);

  if (initial.render) {
    return (
      <div
        className="bg-black overflow-hidden"
        style={{ width: initial.width, height: initial.height }}
      >
        <StageViewport
          frame={frame}
          playing={false}
          speed={1}
          loopShot={false}
          post={{ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false }}
          lightOverride="auto"
          onFrameChange={setFrame}
          renderMode
        />
      </div>
    );
  }

  const handleDownloadShots = () => {
    const json = JSON.stringify(buildShotsJson(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shots.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0e1014] text-[#eceef2]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-white/10 bg-[#0e1014] px-4 py-3 lg:px-6">
        <a
          href="#stage"
          onClick={(e) => {
            e.preventDefault();
            setTab('stage');
          }}
          className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          Animated Shorts Studio
        </a>

        <nav className="flex items-center gap-5 overflow-x-auto text-sm font-medium" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-amber-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden sm:flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadShots}
            className="rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-[#0e1014] hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            Ekspor JSON
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {tab === 'stage' && (
          <StageWorkspace frame={frame} onFrameChange={setFrame} autostart={initial.autostart} />
        )}
        {tab === 'characters' && <CharacterLab />}
        {tab === 'rulebook' && <RulebookView />}
        {tab === 'pipeline' && <PipelineView />}
      </main>
    </div>
  );
}

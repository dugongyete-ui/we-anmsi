import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import { World } from '../engine/bridge/world';
import { setRenderProfile } from '../engine/bridge/cast';
import { InkPass, noInkFallback } from '../engine/bridge/ink';
import { LensBlur, GrainEffect } from '../engine/bridge/lensblur';
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from '../engine/bridge/grade';
import { FLASH_AT, FPS, SHOTS, TOTAL, dofAt, shotAt } from '../engine/bridge/story';

export type PostToggles = {
  ink: boolean;
  lens: boolean;
  pre: boolean;
  bloom: boolean;
  grade: boolean;
  grain: boolean;
};

export type StageViewportHandle = {
  exportPng: () => string | null;
};

type Props = {
  frame: number;
  playing: boolean;
  speed: number;
  loopShot: boolean;
  post: PostToggles;
  lightOverride: 'auto' | 'day' | 'golden';
  onFrameChange: (frame: number) => void;
  onStatusChange?: (info: { isSoftwareGl: boolean; ready: boolean; error: string | null }) => void;
  renderMode?: boolean;
};

const detectSoftwareGl = (): boolean => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.5,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

export const StageViewport = forwardRef<StageViewportHandle, Props>(function StageViewport(
  { frame, playing, speed, loopShot, post, lightOverride, onFrameChange, onStatusChange, renderMode = false },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const propsRef = useRef({ frame, playing, speed, loopShot, post, lightOverride, onFrameChange, onStatusChange });
  propsRef.current = { frame, playing, speed, loopShot, post, lightOverride, onFrameChange, onStatusChange };

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    world: World;
    composer: EffectComposer | null;
    inkPass: InkPass | null;
    lens: LensBlur | null;
    bloom: BloomEffect | null;
    grade: GradeEffect | null;
    grain: GrainEffect | null;
    tone: ToneMappingEffect | null;
    isSoftwareGl: boolean;
    renderFrame: (f: number) => void;
    requestRender: () => void;
    rebuildPost: (next: PostToggles) => void;
    playFrame: number;
    lastTickMs: number;
    lastNotifyMs: number;
  } | null>(null);

  const flashAlpha = frame >= FLASH_AT && frame < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][frame - FLASH_AT] : 0;

  useImperativeHandle(ref, () => ({
    exportPng: () => {
      const eng = engineRef.current;
      if (!eng) return null;
      eng.renderFrame(propsRef.current.frame);
      try {
        return eng.renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
  }));

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let initTimer = 0;
    let rafId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let savedLight: 'day' | 'golden' | null = null;
    let cleanupFn: (() => void) | null = null;

    initTimer = window.setTimeout(() => {
      if (disposed || !mountRef.current) return;
      const host = mountRef.current;
      const isSoftwareGl = detectSoftwareGl();

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: false,
          stencil: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'WebGL initialization failed';
        setInitError(msg);
        propsRef.current.onStatusChange?.({ isSoftwareGl, ready: false, error: msg });
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

      const rect = host.getBoundingClientRect();
      const initW = Math.max(270, Math.round(rect.width || 405));
      const initH = Math.max(480, Math.round(rect.height || 720));
      renderer.setSize(initW, initH, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.setAttribute('aria-label', 'Live 3D cartoon animation viewport');
      host.appendChild(renderer.domElement);

      const onLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onRestored = () => {
        setContextLost(false);
        engineRef.current?.requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', onLost);
      renderer.domElement.addEventListener('webglcontextrestored', onRestored);

      if (isSoftwareGl) {
        // Proportional sprite sizing for the actual output resolution + persistent LRU cache
        const spriteScale = Math.max(0.32, Math.min(0.6, (initH / 2560) * 1.15));
        setRenderProfile({
          spriteScale,
          anisotropy: 1,
          phaseSteps: renderMode ? 24 : 30,
          cacheLimit: 240,
        });
      } else {
        setRenderProfile({ spriteScale: 1, anisotropy: 8, phaseSteps: 120, cacheLimit: 180 });
      }

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.2, 1500);
      const world = new World({}, { maxAnisotropy: isSoftwareGl ? 1 : 16 });
      scene.add(world.root);

      let inkPass: InkPass | null = null;
      let lens: LensBlur | null = null;
      let bloom: BloomEffect | null = null;
      let tone: ToneMappingEffect | null = null;
      let grade: GradeEffect | null = null;
      let grain: GrainEffect | null = null;
      let composer: EffectComposer | null = null;

      if (!isSoftwareGl) {
        inkPass = new InkPass(scene, camera);
        lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
        bloom = makeBloom();
        tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
        grade = new GradeEffect(GRADES.day, GRADE_STRENGTH.day);
        grain = new GrainEffect({ amount: 0.025, cellPx: 1.5 });
        composer = new EffectComposer(renderer, {
          multisampling: 4,
          frameBufferType: THREE.HalfFloatType,
        });
        composer.setSize(initW, initH, false);
      }

      const fwd = new THREE.Vector3();
      const fpt = new THREE.Vector3();
      const target = new THREE.Vector3();

      const rebuildPost = (cfg: PostToggles) => {
        if (!composer || !inkPass || !lens || !bloom || !tone || !grade || !grain) return;
        composer.removeAllPasses();
        composer.addPass(new RenderPass(scene, camera));
        if (cfg.ink) composer.addPass(inkPass);
        if (cfg.lens && cfg.pre) composer.addPass(new EffectPass(camera, lens.pre));
        if (cfg.lens) composer.addPass(new EffectPass(camera, lens.main));
        const merged: Array<BloomEffect | ToneMappingEffect | GradeEffect | GrainEffect> = [];
        if (cfg.bloom) merged.push(bloom);
        merged.push(tone);
        if (cfg.grade) merged.push(grade);
        if (cfg.grain) merged.push(grain);
        composer.addPass(new EffectPass(camera, ...merged));
      };

      rebuildPost(propsRef.current.post);

      const renderFrame = (rawFrame: number) => {
        if (disposed) return;
        const f = Math.max(0, Math.min(TOTAL - 1, Math.round(rawFrame)));
        const shot = shotAt(f);
        const override = propsRef.current.lightOverride;

        const origLight = shot.light;
        if (override !== 'auto') {
          shot.light = override;
          savedLight = origLight;
        }

        target.copy(world.update(shot.id, f, camera, scene));
        noInkFallback(world.root);

        if (lens && grade && grain && composer) {
          const d = dofAt(f);
          camera.getWorldDirection(fwd);
          if (d.focus) fpt.set(...d.focus(f));
          else fpt.copy(target);
          lens.focus = Math.max(0.3, fpt.sub(camera.position).dot(fwd));
          lens.cInf = d.cInf;
          gradeFor(grade, shot.light);
          grain.seed = f;
        }

        if (savedLight !== null) {
          shot.light = savedLight;
          savedLight = null;
        }

        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
      };

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          timerId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 5);
      };

      const requestRender = () => {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        rafId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          renderFrame(propsRef.current.frame);
          const done = () => {
            renderBusy = false;
            if (renderDirty && !disposed) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      };

      const resize = () => {
        if (!host || disposed) return;
        const r = host.getBoundingClientRect();
        const w = Math.max(270, Math.round(r.width));
        const h = Math.max(480, Math.round(r.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        composer?.setSize(w, h, false);
        requestRender();
      };

      const ro = new ResizeObserver(resize);
      ro.observe(host);

      engineRef.current = {
        renderer,
        scene,
        camera,
        world,
        composer,
        inkPass,
        lens,
        bloom,
        grade,
        grain,
        tone,
        isSoftwareGl,
        renderFrame,
        requestRender,
        rebuildPost,
        playFrame: propsRef.current.frame,
        lastTickMs: performance.now(),
        lastNotifyMs: 0,
      };

      renderFrame(propsRef.current.frame);
      setReady(true);
      propsRef.current.onStatusChange?.({ isSoftwareGl, ready: true, error: null });

      let flashCanvas: HTMLCanvasElement | null = null;
      if (renderMode) {
        (window as unknown as { __bridgeRender?: unknown }).__bridgeRender = {
          ready: true,
          total: TOTAL,
          fps: FPS,
          isSoftwareGl,
          width: renderer.domElement.width,
          height: renderer.domElement.height,
          renderFrameBase64: (f: number, quality = 0.9) => {
            renderFrame(f);
            const flashAlphaVal = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
            if (flashAlphaVal > 0) {
              if (!flashCanvas) {
                flashCanvas = document.createElement('canvas');
                flashCanvas.width = renderer.domElement.width;
                flashCanvas.height = renderer.domElement.height;
              }
              const ctx = flashCanvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(renderer.domElement, 0, 0);
                ctx.fillStyle = `rgba(255,255,255,${flashAlphaVal})`;
                ctx.fillRect(0, 0, flashCanvas.width, flashCanvas.height);
                return flashCanvas.toDataURL('image/jpeg', quality).slice(23);
              }
            }
            return renderer.domElement.toDataURL('image/jpeg', quality).slice(23);
          },
        };
      }

      cleanupFn = () => {
        if (renderMode) {
          delete (window as unknown as { __bridgeRender?: unknown }).__bridgeRender;
        }
        ro.disconnect();
        renderer.domElement.removeEventListener('webglcontextlost', onLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
        inkPass?.dispose();
        lens?.dispose();
        bloom?.dispose();
        grade?.dispose();
        grain?.dispose();
        composer?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
        engineRef.current = null;
      };
    }, 32);

    return () => {
      disposed = true;
      clearTimeout(initTimer);
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      cleanupFn?.();
    };
  }, []);

  // Re-render on paused scrub / light override change
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (!playing) {
      eng.playFrame = frame;
      eng.requestRender();
    }
  }, [frame, lightOverride, playing]);

  // Rebuild post chain when toggles change
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.rebuildPost(post);
    if (!playing) eng.requestRender();
  }, [post, playing]);

  // Playback loop (30 fps authored timing; software-WebGL paced via afterDraw)
  useEffect(() => {
    if (!playing) return;
    const eng = engineRef.current;
    if (!eng) return;

    let stopped = false;
    let rafId = 0;
    let timerId = 0;
    eng.playFrame = propsRef.current.frame;
    eng.lastTickMs = performance.now();

    const stepLoop = () => {
      if (stopped || !engineRef.current) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - eng.lastTickMs) / 1000);
      eng.lastTickMs = now;

      let next = eng.playFrame + dt * FPS * propsRef.current.speed;
      if (propsRef.current.loopShot) {
        const s = shotAt(Math.floor(eng.playFrame));
        const def = SHOTS[s.id - 1];
        if (next >= def.b) next = def.a;
        if (next < def.a) next = def.a;
      } else if (next >= TOTAL) {
        next = 0;
      }

      eng.playFrame = next;
      const intFrame = Math.floor(next);
      eng.renderFrame(intFrame);

      if (now - eng.lastNotifyMs >= 95) {
        eng.lastNotifyMs = now;
        propsRef.current.onFrameChange(intFrame);
      }

      if (eng.isSoftwareGl) {
        const gl = eng.renderer.getContext() as WebGL2RenderingContext;
        if (gl?.fenceSync) {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (stopped) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) timerId = window.setTimeout(poll, 5);
            else {
              if (sync) gl.deleteSync(sync);
              timerId = window.setTimeout(stepLoop, 80);
            }
          };
          timerId = window.setTimeout(poll, 5);
        } else {
          timerId = window.setTimeout(stepLoop, 80);
        }
      } else {
        rafId = requestAnimationFrame(stepLoop);
      }
    };

    rafId = requestAnimationFrame(stepLoop);

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      propsRef.current.onFrameChange(Math.floor(eng.playFrame));
    };
  }, [playing]);

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-lg border border-white/10 bg-[#171b22] shadow-2xl"
      data-testid="stage-canvas-frame"
      data-ready={ready ? 'true' : 'false'}
      data-frame={frame}
      style={{ aspectRatio: '9 / 16' }}
    >
      <div ref={mountRef} className="h-full w-full" />

      {flashAlpha > 0 && (
        <div
          className="pointer-events-none absolute inset-0 bg-white"
          style={{ opacity: flashAlpha }}
          aria-hidden="true"
        />
      )}

      {!ready && !initError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141820] px-6 text-center">
          <p className="font-display text-base font-semibold text-white">Menyiapkan Dunia Jembatan</p>
          <p className="mt-1 text-xs text-slate-400">Membangun kota prosedural, tekstur lukis, dan kartu karakter…</p>
        </div>
      )}

      {(contextLost || initError) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141820] px-6 text-center">
          <p className="font-display text-base font-semibold text-amber-300">
            {contextLost ? 'Konteks WebGL dijeda' : 'Viewport tidak tersedia'}
          </p>
          <p className="mt-2 max-w-[26ch] text-xs leading-relaxed text-slate-400">
            {initError ?? 'Menunggu konteks grafis pulih secara otomatis.'}
          </p>
        </div>
      )}
    </div>
  );
});

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { CURATED_PROTOCOLS } from './data/protocols';
import type { LegacyCaptureSummary, ProtocolSpec } from './types/protocol';
import { TopologyScene } from './components/TopologyScene';
import { SequenceDiagram } from './components/SequenceDiagram';
import { PacketInspector } from './components/PacketInspector';
import { TroubleshootingPanel } from './components/TroubleshootingPanel';

// Dynamically import migrated legacy captures if present
import legacyData from './data/legacyCaptures.json';

const LEGACY_SCENES: LegacyCaptureSummary[] =
  (legacyData as unknown as { scenes?: LegacyCaptureSummary[] })?.scenes || [];

const LAYER_GROUPS = ['全部', 'L2 链路层', 'L3 网络层', 'L4 传输层', 'L7 应用与安全', '路由与高可用'] as const;

function legacyToProtocolSpec(cap: LegacyCaptureSummary): ProtocolSpec {
  const kindMap = (cls?: string) => {
    if (cls === 'server') return 'server';
    if (cls === 'dns') return 'dns';
    if (cls === 'relay') return 'router';
    return 'pc';
  };
  return {
    id: `legacy-${cap.id}`,
    name: cap.name,
    shortName: cap.family,
    layerGroup: 'L3 网络层',
    osi: ['L2', 'L3'],
    accent: cap.accent || '#38bdf8',
    rfcs: [],
    summary: cap.summary || `来自真实抓包文件 ${cap.file}（${cap.rel}）`,
    keyConcepts: [cap.family, `${cap.stepCount} 帧真实抓包`],
    curated: false,
    nodes: (cap.nodes || []).map((n) => ({
      id: n.id,
      label: n.label,
      sub: n.sub,
      kind: kindMap(n.cls),
      x: n.x,
      y: n.y,
    })),
    links: (cap.links || []).map(([a, b], i) => ({
      id: `l-${i}`,
      a,
      b,
      status: 'up',
    })),
    flows: [
      {
        id: 'legacy-replay',
        title: `真实抓包回放 (${cap.file})`,
        kind: 'normal',
        badge: 'PCAP',
        description: `MD5: ${cap.md5}`,
        steps: (cap.steps || []).map((st, idx) => ({
          id: `ls-${idx}`,
          label: st.label || `Frame ${idx + 1}`,
          kind: st.kind === 'error' ? 'error' : 'data',
          from: st.from,
          to: st.to,
          path: st.path,
          summary: st.summary || st.desc || '真实抓包帧。',
          why: st.why || '来自 tshark 真实字段解析。',
          rfc: st.rfc || 'PCAP 真实数据',
          note: st.note,
          layers: (st.layers || []).map((ly, li) => ({
            id: `ly-${li}`,
            osi: 'L3',
            name: ly.layer,
            color: li === 0 ? '#0ea5e9' : li === 1 ? '#38bdf8' : '#a78bfa',
            headerBits: Math.max(32, (ly.fields || []).length * 16),
            fields: (ly.fields || []).map(([k, v], fi) => ({
              id: `f-${fi}`,
              name: k,
              bitOffset: fi * 16,
              bitLength: 16,
              value: String(v),
              displayValue: String(v),
              description: `${ly.layer} 字段`,
            })),
          })),
        })),
      },
    ],
  };
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [mode, setMode] = useState<'curated' | 'legacy'>('curated');
  const [layerFilter, setLayerFilter] = useState<string>('全部');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(CURATED_PROTOCOLS[2]?.id || CURATED_PROTOCOLS[0].id);
  const [flowId, setFlowId] = useState<string>('');
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Listen for macOS menu bar Tray quick-jump IPC
  useEffect(() => {
    const env = (window as unknown as { desktopEnv?: { onJumpProtocol?: (fn: (id: string) => void) => () => void } }).desktopEnv;
    if (!env?.onJumpProtocol) return;
    return env.onJumpProtocol((protocolId) => {
      const target = CURATED_PROTOCOLS.find((p) => p.id === protocolId);
      if (target) {
        setMode('curated');
        setLayerFilter('全部');
        setSearch('');
        setSelectedId(target.id);
        setFlowId(target.flows[0]?.id || '');
        setStepIndex(0);
        setProgress(0.45);
        setPlaying(false);
      }
    });
  }, []);

  const legacySpecs = useMemo(() => LEGACY_SCENES.map(legacyToProtocolSpec), []);

  const filteredCurated = useMemo(() => {
    return CURATED_PROTOCOLS.filter((p) => {
      if (layerFilter !== '全部' && p.layerGroup !== layerFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (p.name + ' ' + p.shortName + ' ' + p.summary + ' ' + p.layerGroup).toLowerCase().includes(q);
    });
  }, [layerFilter, search]);

  const filteredLegacy = useMemo(() => {
    return legacySpecs.filter((p) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (p.name + ' ' + p.shortName + ' ' + p.summary).toLowerCase().includes(q);
    });
  }, [legacySpecs, search]);

  const activeProtocol: ProtocolSpec = useMemo(() => {
    const pool = mode === 'curated' ? CURATED_PROTOCOLS : legacySpecs;
    return pool.find((p) => p.id === selectedId) || pool[0] || CURATED_PROTOCOLS[0];
  }, [mode, selectedId, legacySpecs]);

  const activeFlow = useMemo(() => {
    return activeProtocol.flows.find((f) => f.id === flowId) || activeProtocol.flows[0];
  }, [activeProtocol, flowId]);

  const activeStep = activeFlow.steps[stepIndex] || activeFlow.steps[0] || null;

  // Reset step when protocol/flow changes
  useEffect(() => {
    setStepIndex(0);
    setProgress(0.45);
    setPlaying(false);
  }, [activeProtocol.id, activeFlow.id]);

  // Smooth RAF animation loop
  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    lastTsRef.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTsRef.current) / 1000;
      lastTsRef.current = now;
      setProgress((prev) => {
        const next = prev + dt * 0.48 * speed;
        if (next >= 1) {
          if (stepIndex < activeFlow.steps.length - 1) {
            setStepIndex((i) => i + 1);
            return 0;
          }
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, speed, stepIndex, activeFlow.steps.length]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        setStepIndex((i) => Math.min(activeFlow.steps.length - 1, i + 1));
        setProgress(0.5);
      } else if (e.code === 'ArrowLeft') {
        setStepIndex((i) => Math.max(0, i - 1));
        setProgress(0.5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeFlow.steps.length]);

  const selectProtocol = (p: ProtocolSpec) => {
    setSelectedId(p.id);
    setFlowId(p.flows[0]?.id || '');
    setStepIndex(0);
    setProgress(0.5);
    setPlaying(false);
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">PE</div>
          <div>
            <div className="brand-title">Protocol Explorer</div>
            <div className="brand-sub">交互学习与排错实验室 · v2</div>
          </div>
        </div>

        <div className="mode-switch">
          <button
            type="button"
            className={mode === 'curated' ? 'active' : ''}
            onClick={() => {
              setMode('curated');
              selectProtocol(CURATED_PROTOCOLS[0]);
            }}
          >
            <BookOpen size={14} /> 核心精讲 ({CURATED_PROTOCOLS.length})
          </button>
          <button
            type="button"
            className={mode === 'legacy' ? 'active' : ''}
            onClick={() => {
              setMode('legacy');
              if (legacySpecs[0]) selectProtocol(legacySpecs[0]);
            }}
          >
            <Archive size={14} /> 真实抓包库 ({LEGACY_SCENES.length})
          </button>
        </div>

        <div className="topbar-right">
          <span className="kbd-hint">Space 播放 · ←/→ 切换步</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="切换深色/浅色主题"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <div className="workspace">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="search-box">
            <Search size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={mode === 'curated' ? '搜索核心协议…' : '搜索 115 个抓包…'}
            />
          </div>

          {mode === 'curated' && (
            <div className="group-chips">
              {LAYER_GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={layerFilter === g ? 'active' : ''}
                  onClick={() => setLayerFilter(g)}
                >
                  {g.replace(' ', '\u00A0')}
                </button>
              ))}
            </div>
          )}

          <div className="proto-list">
            {(mode === 'curated' ? filteredCurated : filteredLegacy).map((p) => {
              const faultCount = p.flows.filter((f) => f.kind === 'fault').length;
              const active = p.id === activeProtocol.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`proto-item ${active ? 'active' : ''}`}
                  style={{ '--proto-accent': p.accent } as React.CSSProperties}
                  onClick={() => selectProtocol(p)}
                >
                  <div className="pi-top">
                    <span className="pi-dot" style={{ background: p.accent }} />
                    <span className="pi-short">{p.shortName}</span>
                    {faultCount > 0 && (
                      <span className="pi-faults">
                        <AlertTriangle size={11} /> {faultCount} 故障
                      </span>
                    )}
                  </div>
                  <div className="pi-name">{p.name}</div>
                  <div className="pi-meta">
                    {p.curated ? p.layerGroup : `${p.flows[0]?.steps.length || 0} 帧抓包`}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Stage */}
        <main className="main-stage">
          {/* Protocol Header */}
          <section className="hero">
            <div className="hero-top">
              <div>
                <div className="hero-badges">
                  <span className="osi-badge" style={{ borderColor: activeProtocol.accent, color: activeProtocol.accent }}>
                    {activeProtocol.osi.join(' / ')}
                  </span>
                  {activeProtocol.defaultPort && <span className="meta-badge">{activeProtocol.defaultPort}</span>}
                  {activeProtocol.rfcs.map((r) => (
                    <span key={r.no} className="rfc-pill">RFC {r.no}</span>
                  ))}
                </div>
                <h1>{activeProtocol.name}</h1>
              </div>
              <div className="concept-pills">
                {activeProtocol.keyConcepts.slice(0, 4).map((c) => (
                  <span key={c} className="concept-pill">{c}</span>
                ))}
              </div>
            </div>
            <p className="hero-summary">{activeProtocol.summary}</p>

            {/* Flow Switcher (Normal vs Fault Branches) */}
            <div className="flow-switcher">
              {activeProtocol.flows.map((f) => {
                const isActive = f.id === activeFlow.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    className={`flow-pill ${f.kind} ${isActive ? 'active' : ''}`}
                    onClick={() => setFlowId(f.id)}
                  >
                    {f.kind === 'normal' ? <CheckCircle2 size={14} /> : <ShieldAlert size={14} />}
                    <span>{f.title}</span>
                    {f.badge && <span className="fp-badge">{f.badge}</span>}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Animated Topology + Controls */}
          <section className="panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="panel-num">01</span>
                <span>网络拓扑 · 封装动画</span>
              </div>
              <div className="player-bar">
                <button type="button" className="icon-btn" onClick={() => { setStepIndex(0); setProgress(0); setPlaying(false); }} title="重头开始">
                  <RotateCcw size={14} />
                </button>
                <button type="button" className="icon-btn" onClick={() => { setStepIndex((i) => Math.max(0, i - 1)); setProgress(0.5); }} title="上一步">
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className="play-btn"
                  onClick={() => {
                    if (!playing && progress >= 0.99 && stepIndex === activeFlow.steps.length - 1) {
                      setStepIndex(0);
                      setProgress(0);
                    }
                    setPlaying((p) => !p);
                  }}
                >
                  {playing ? <Pause size={14} /> : <Play size={14} />}
                  <span>{playing ? '暂停' : '播放'}</span>
                </button>
                <button type="button" className="icon-btn" onClick={() => { setStepIndex((i) => Math.min(activeFlow.steps.length - 1, i + 1)); setProgress(0.5); }} title="下一步">
                  <ChevronRight size={15} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={progress}
                  onChange={(e) => {
                    setPlaying(false);
                    setProgress(parseFloat(e.target.value));
                  }}
                  className="scrub-slider"
                />
                <div className="speed-group">
                  {[0.5, 1, 2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      className={speed === sp ? 'active' : ''}
                      onClick={() => setSpeed(sp)}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <TopologyScene protocol={activeProtocol} step={activeStep} progress={progress} />
          </section>

          {/* Lower Workbench: Sequence Diagram + 4-in-1 Packet Inspector */}
          <div className="workbench-grid">
            <section className="panel">
              <div className="panel-head">
                <div className="panel-title">
                  <span className="panel-num">02</span>
                  <span>交互时序图</span>
                </div>
                <span className="panel-sub">{activeFlow.steps.length} 步</span>
              </div>
              <SequenceDiagram
                protocol={activeProtocol}
                steps={activeFlow.steps}
                activeStepIndex={stepIndex}
                onSelectStep={(idx) => {
                  setStepIndex(idx);
                  setProgress(0.5);
                  setPlaying(false);
                }}
              />
            </section>

            <section className="panel">
              <div className="panel-head">
                <div className="panel-title">
                  <span className="panel-num">03</span>
                  <span>报文交互检查器（封装 / Hex-Bit / 改包 / Diff）</span>
                </div>
              </div>
              <PacketInspector
                step={activeStep}
                stepIndex={stepIndex}
                totalSteps={activeFlow.steps.length}
                labRules={activeFlow.labRules}
              />
            </section>
          </div>

          {/* Troubleshooting Card & Interactive Challenge Mode */}
          <TroubleshootingPanel
            flow={activeFlow}
            onJumpToStep={(idx) => {
              setStepIndex(Math.min(activeFlow.steps.length - 1, Math.max(0, idx)));
              setProgress(0.55);
              setPlaying(false);
            }}
          />
        </main>
      </div>
    </div>
  );
}

import React, { useMemo } from 'react';
import type { FlowStep, LinkStatus, ProtocolSpec, StepKind, TopoNode } from '../types/protocol';
import { DeviceIcon } from './DeviceIcons';

interface TopologySceneProps {
  protocol: ProtocolSpec;
  step: FlowStep | null;
  progress: number; // 0..1 within current step
}

function stepColor(kind: StepKind, fallback: string): string {
  switch (kind) {
    case 'error':
    case 'drop':
    case 'rst':
      return '#ef4444';
    case 'timeout':
    case 'retransmit':
      return '#f59e0b';
    case 'ack':
      return '#22c55e';
    case 'encrypted':
      return '#10b981';
    case 'control':
      return '#a78bfa';
    case 'handshake':
      return '#38bdf8';
    default:
      return fallback;
  }
}

function linkStyle(status: LinkStatus | undefined): { stroke: string; dash?: string; width: number } {
  switch (status) {
    case 'down':
      return { stroke: '#ef4444', dash: '6 6', width: 2.5 };
    case 'blocked':
      return { stroke: '#f59e0b', dash: '4 5', width: 2.5 };
    case 'degraded':
      return { stroke: '#f97316', dash: '8 4', width: 2.5 };
    case 'encrypted':
      return { stroke: '#10b981', width: 2.8 };
    default:
      return { stroke: 'var(--link-stroke)', width: 2.2 };
  }
}

function positionOnPath(
  nodes: TopoNode[],
  pathIds: string[],
  rawProgress: number,
  dropAt?: number,
) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  if (pathIds.length < 2) return null;

  const clamped = dropAt !== undefined ? Math.min(rawProgress, dropAt) : Math.min(Math.max(rawProgress, 0), 1);
  const dropped = dropAt !== undefined && rawProgress >= dropAt - 0.015;

  const segs = pathIds.length - 1;
  const scaled = Math.min(Math.max(clamped, 0), 1) * segs;
  const idx = Math.min(Math.floor(scaled), segs - 1);
  const local = Math.min(Math.max(scaled - idx, 0), 1);

  const a = byId.get(pathIds[idx]);
  const b = byId.get(pathIds[idx + 1]);
  if (!a || !b) return null;

  return {
    x: a.x + (b.x - a.x) * local,
    y: a.y + (b.y - a.y) * local,
    from: a.id,
    to: b.id,
    dropped,
  };
}

export const TopologyScene: React.FC<TopologySceneProps> = ({ protocol, step, progress }) => {
  const pktInfo = useMemo(() => {
    if (!step) return null;
    const path = step.path && step.path.length >= 2 ? step.path : [step.from, step.to];
    return positionOnPath(protocol.nodes, path, progress, step.dropAt);
  }, [protocol.nodes, step, progress]);

  const byId = useMemo(() => new Map(protocol.nodes.map((n) => [n.id, n])), [protocol.nodes]);
  const color = step ? stepColor(step.kind, protocol.accent) : protocol.accent;

  // Broadcast fan-out particles (e.g., ARP Request flooding out other switch ports)
  const broadcastParticles = useMemo(() => {
    if (!step?.broadcastTargets?.length || !step.path || step.path.length < 3) return [];
    const hub = byId.get(step.path[1]);
    if (!hub || progress < 0.5) return [];
    const local = Math.min(1, Math.max(0, (progress - 0.5) * 2));
    return step.broadcastTargets
      .map((tid) => {
        const target = byId.get(tid);
        if (!target) return null;
        return {
          id: tid,
          x: hub.x + (target.x - hub.x) * local,
          y: hub.y + (target.y - hub.y) * local,
          hubX: hub.x,
          hubY: hub.y,
          tx: target.x,
          ty: target.y,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [step, byId, progress]);

  return (
    <div className="topo-wrap">
      <svg viewBox="0 0 900 350" className="topo-svg" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="pe-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="var(--grid-dot)" />
          </pattern>
          <filter id="pe-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="900" height="350" fill="url(#pe-grid)" rx="12" />

        {/* Links */}
        {protocol.links.map((link) => {
          const a = byId.get(link.a);
          const b = byId.get(link.b);
          if (!a || !b) return null;
          const override = step?.linkOverrides?.[link.id];
          const status = override || link.status || 'up';
          const ls = linkStyle(status);
          const isLit =
            pktInfo &&
            ((pktInfo.from === a.id && pktInfo.to === b.id) || (pktInfo.from === b.id && pktInfo.to === a.id));
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;

          return (
            <g key={link.id}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isLit ? color : ls.stroke}
                strokeWidth={isLit ? 3.5 : ls.width}
                strokeDasharray={ls.dash}
                strokeOpacity={isLit ? 1 : 0.78}
                className={isLit ? 'link-active' : undefined}
              />
              {link.label && (
                <g transform={`translate(${mx}, ${my - 14})`}>
                  <rect
                    x={-44}
                    y={-11}
                    width={88}
                    height={20}
                    rx={6}
                    fill="var(--surface-elevated)"
                    stroke={status === 'down' ? '#ef4444' : status === 'blocked' ? '#f59e0b' : 'var(--border)'}
                    strokeWidth="1"
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="500"
                    fill={status === 'down' ? '#f87171' : status === 'blocked' ? '#fbbf24' : 'var(--text-muted)'}
                  >
                    {link.label}
                  </text>
                </g>
              )}
              {(status === 'down' || status === 'blocked') && (
                <g transform={`translate(${mx}, ${my + 18})`}>
                  <circle r="10" fill={status === 'down' ? '#ef4444' : '#f59e0b'} fillOpacity="0.18" stroke={status === 'down' ? '#ef4444' : '#f59e0b'} strokeWidth="1.4" />
                  <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill={status === 'down' ? '#f87171' : '#fbbf24'}>
                    ✕
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Nodes */}
        {protocol.nodes.map((node) => {
          const isSrc = step?.from === node.id;
          const isDst = step?.to === node.id;
          const isHop = pktInfo?.from === node.id || pktInfo?.to === node.id;
          const stateText = step?.stateChanges?.[node.id];

          return (
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`} className="topo-node">
              {(isSrc || isDst || isHop) && (
                <circle
                  r="42"
                  fill={isSrc || isDst ? color : protocol.accent}
                  fillOpacity="0.14"
                  stroke={isSrc || isDst ? color : protocol.accent}
                  strokeWidth="1.5"
                  strokeDasharray={isDst ? '4 4' : undefined}
                />
              )}
              <circle
                r="32"
                fill="var(--node-bg)"
                stroke={isSrc || isDst ? color : 'var(--border-strong)'}
                strokeWidth={isSrc || isDst ? 2.2 : 1.5}
              />
              <g style={{ color: 'var(--text-primary)' }}>
                <DeviceIcon kind={node.kind} accent={isSrc || isDst ? color : protocol.accent} size={36} />
              </g>
              <text x="0" y="52" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--text-primary)">
                {node.label}
              </text>
              {node.sub && (
                <text x="0" y="69" textAnchor="middle" fontSize="11" fill="var(--text-muted)">
                  {node.sub}
                </text>
              )}
              {stateText && (
                <g transform="translate(0, 88)">
                  <rect
                    x={-Math.max(58, stateText.length * 4.2 + 16)}
                    y={-11}
                    width={Math.max(116, stateText.length * 8.4 + 32)}
                    height={21}
                    rx={10}
                    fill={stateText.includes('⚠') ? 'rgba(239,68,68,0.18)' : 'rgba(56,189,248,0.15)'}
                    stroke={stateText.includes('⚠') ? '#ef4444' : color}
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontSize="10.2"
                    fontWeight="600"
                    fill={stateText.includes('⚠') ? '#fca5a5' : color}
                  >
                    {stateText.slice(0, 26)}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Broadcast fan-out copies (e.g. L2 ARP Request flooding) */}
        {broadcastParticles.map((bp) => (
          <g key={`bc-${bp.id}`}>
            <line
              x1={bp.hubX}
              y1={bp.hubY}
              x2={bp.tx}
              y2={bp.ty}
              stroke={color}
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeOpacity="0.65"
            />
            <g transform={`translate(${bp.x}, ${bp.y})`}>
              <circle r="13" fill={color} fillOpacity="0.2" />
              <circle r="6" fill={color} stroke="#ffffff" strokeWidth="1.5" />
              <text x="0" y="-16" textAnchor="middle" fontSize="9.5" fontWeight="600" fill={color}>
                泛洪副本 (忽略)
              </text>
            </g>
          </g>
        ))}

        {/* Animated Packet Particle + Encapsulation Pill */}
        {step && pktInfo && (
          <g transform={`translate(${pktInfo.x}, ${pktInfo.y})`} style={{ transition: 'none' }}>
            {pktInfo.dropped ? (
              <g>
                <circle r="24" fill="#ef4444" fillOpacity="0.22" stroke="#ef4444" strokeWidth="2" className="drop-burst" />
                <text x="0" y="6" textAnchor="middle" fontSize="18" fontWeight="800" fill="#ef4444">
                  ✕
                </text>
                <g transform="translate(0, -40)">
                  <rect x="-52" y="-13" width="104" height="24" rx="12" fill="#450a0a" stroke="#ef4444" strokeWidth="1.4" />
                  <text x="0" y="3" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fecaca">
                    DROP · 丢包
                  </text>
                </g>
              </g>
            ) : (
              <g>
                <circle r="18" fill={color} fillOpacity="0.24" filter="url(#pe-glow)" />
                <circle r="8.5" fill={color} stroke="#ffffff" strokeWidth="2" />
                {/* Encapsulation layer dots */}
                <g transform="translate(0, -34)">
                  <rect
                    x={-Math.max(58, step.label.length * 3.8 + 20)}
                    y={-15}
                    width={Math.max(116, step.label.length * 7.6 + 40)}
                    height={26}
                    rx={13}
                    fill="var(--surface-elevated)"
                    stroke={color}
                    strokeWidth="1.4"
                  />
                  <text x="0" y="2" textAnchor="middle" fontSize="11" fontWeight="600" fill={color}>
                    {step.label}
                  </text>
                </g>
                {/* Stacked mini OSI capsules below dot */}
                <g transform="translate(0, 18)">
                  {step.layers.map((layer, idx) => (
                    <rect
                      key={layer.id}
                      x={idx * 16 - (step.layers.length * 16) / 2 + 1}
                      y={0}
                      width={14}
                      height={5}
                      rx={2}
                      fill={layer.color}
                    />
                  ))}
                </g>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

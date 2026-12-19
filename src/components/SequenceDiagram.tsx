import React from 'react';
import type { FlowStep, ProtocolSpec, StepKind } from '../types/protocol';

interface SequenceDiagramProps {
  protocol: ProtocolSpec;
  steps: FlowStep[];
  activeStepIndex: number;
  onSelectStep: (idx: number) => void;
}

function kindBadgeColor(kind: StepKind): string {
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
    default:
      return '#38bdf8';
  }
}

export const SequenceDiagram: React.FC<SequenceDiagramProps> = ({
  protocol,
  steps,
  activeStepIndex,
  onSelectStep,
}) => {
  const nodes = protocol.nodes;
  const colW = nodes.length > 0 ? 100 / nodes.length : 100;
  const indexOf = (id: string) => nodes.findIndex((n) => n.id === id);

  return (
    <div className="seq-wrap">
      <div className="seq-header" style={{ gridTemplateColumns: `repeat(${nodes.length}, 1fr)` }}>
        {nodes.map((n) => (
          <div key={n.id} className="seq-col-title">
            <span className="seq-node-name">{n.label}</span>
            {n.sub && <span className="seq-node-sub">{n.sub}</span>}
          </div>
        ))}
      </div>

      <div className="seq-body">
        {/* Vertical lifelines */}
        <div className="seq-lifelines">
          {nodes.map((n, i) => (
            <div key={n.id} className="seq-lifeline" style={{ left: `${i * colW + colW / 2}%` }} />
          ))}
        </div>

        {/* Step rows */}
        {steps.map((s, idx) => {
          const fi = indexOf(s.from);
          const ti = indexOf(s.to);
          const x1 = fi >= 0 ? fi * colW + colW / 2 : colW / 2;
          const x2 = ti >= 0 ? ti * colW + colW / 2 : colW / 2;
          const left = Math.min(x1, x2);
          const rawWidth = Math.max(Math.abs(x2 - x1), 8);
          const width = s.dropAt !== undefined ? rawWidth * Math.min(s.dropAt, 0.92) : rawWidth;
          const dirRight = x2 >= x1;
          const color = kindBadgeColor(s.kind);
          const active = idx === activeStepIndex;

          const isCycle = Boolean(s.path && s.path.length > 2 && s.path[0] === s.path[s.path.length - 1]);
          const arrowLabel = isCycle ? `⟳ ${s.label} (${s.path!.join('→')})` : s.label;

          return (
            <button
              key={s.id}
              type="button"
              className={`seq-row ${active ? 'active' : ''}`}
              onClick={() => onSelectStep(idx)}
            >
              <div className="seq-meta">
                <span className="seq-idx" style={{ background: active ? color : undefined }}>
                  {idx + 1}
                </span>
                <span className="seq-time">{s.timeLabel || ''}</span>
              </div>

              <div className="seq-track">
                <div
                  className="seq-arrow-wrap"
                  style={{
                    left: dirRight ? `${left}%` : `${x1 - width}%`,
                    width: `${width}%`,
                  }}
                >
                  <div className="seq-arrow-label" style={{ color }}>
                    {arrowLabel}
                  </div>
                  <div
                    className={`seq-arrow-line ${s.dropAt !== undefined ? 'dropped' : ''}`}
                    style={{ background: color }}
                  >
                    {s.dropAt !== undefined ? (
                      <span className="seq-drop-x" style={{ [dirRight ? 'right' : 'left']: '-7px', color }}>
                        ✕
                      </span>
                    ) : (
                      <span
                        className="seq-head"
                        style={{
                          [dirRight ? 'right' : 'left']: '-2px',
                          borderTopColor: 'transparent',
                          borderBottomColor: 'transparent',
                          [dirRight ? 'borderLeftColor' : 'borderRightColor']: color,
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

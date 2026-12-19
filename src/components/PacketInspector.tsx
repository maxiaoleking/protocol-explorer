import React, { useMemo, useState } from 'react';
import type { FlowStep, InteractiveOutcome, PacketField, PacketLayer } from '../types/protocol';
import { byteToBin, fieldByteRange, getLayerBytes } from '../engine/bytes';
import { evaluateLabRule, getFieldBitRangeLabel } from '../engine/validator';
import { AlertTriangle, CheckCircle2, Edit3, GitCompare, Layers, Binary, RotateCcw } from 'lucide-react';

interface PacketInspectorProps {
  step: FlowStep | null;
  stepIndex: number;
  totalSteps: number;
  labRules?: InteractiveOutcome[];
}

type InspectorTab = 'stack' | 'hex' | 'lab' | 'diff';

export const PacketInspector: React.FC<PacketInspectorProps> = ({
  step,
  stepIndex,
  totalSteps,
  labRules = [],
}) => {
  const [tab, setTab] = useState<InspectorTab>('stack');
  const [selectedLayerId, setSelectedLayerId] = useState<string>('');
  const [hoverFieldId, setHoverFieldId] = useState<string | null>(null);
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});

  const activeLayer: PacketLayer | null = useMemo(() => {
    if (!step || step.layers.length === 0) return null;
    return step.layers.find((l) => l.id === selectedLayerId) || step.layers[0];
  }, [step, selectedLayerId]);

  const activeBytes = useMemo(() => (activeLayer ? getLayerBytes(activeLayer) : new Uint8Array()), [activeLayer]);

  const hoveredField: PacketField | null = useMemo(() => {
    if (!activeLayer || !hoverFieldId) return null;
    return activeLayer.fields.find((f) => f.id === hoverFieldId) || null;
  }, [activeLayer, hoverFieldId]);

  const hoverRange = hoveredField ? fieldByteRange(hoveredField) : null;

  const anomalyFields = useMemo(() => {
    if (!step) return [];
    const list: { layer: PacketLayer; field: PacketField }[] = [];
    for (const layer of step.layers) {
      for (const f of layer.fields) {
        if (f.isAnomaly) list.push({ layer, field: f });
      }
    }
    return list;
  }, [step]);

  const editableFields = useMemo(() => {
    if (!step) return [];
    const list: { layer: PacketLayer; field: PacketField }[] = [];
    for (const layer of step.layers) {
      for (const f of layer.fields) {
        if (f.editable) list.push({ layer, field: f });
      }
    }
    return list;
  }, [step]);

  const labResults = useMemo(() => {
    if (!step || labRules.length === 0) return [];
    return labRules
      .map((rule) => {
        const layer = step.layers.find((l) => l.id === rule.layerId);
        const field = layer?.fields.find((f) => f.id === rule.fieldId);
        if (!field) return null;
        const key = `${rule.layerId}:${rule.fieldId}`;
        const val = editedValues[key] ?? field.value;
        const triggered = evaluateLabRule(rule, val);
        return { rule, field, val, triggered };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [step, labRules, editedValues]);

  if (!step) {
    return <div className="insp-empty">请选择一个协议场景与步骤</div>;
  }

  return (
    <div className="insp-root">
      {/* Header */}
      <div className="insp-top">
        <div>
          <span className={`kind-pill kind-${step.kind}`}>{step.label}</span>
          {step.timeLabel && <span className="insp-time">{step.timeLabel}</span>}
        </div>
        <span className="insp-counter">
          步骤 {stepIndex + 1} / {totalSteps}
        </span>
      </div>

      {/* Narrative: What / Why / RFC */}
      <div className="insp-narr">
        <div className="narr-row">
          <span className="narr-tag">这一步</span>
          <p>{step.summary}</p>
        </div>
        <div className="narr-row">
          <span className="narr-tag why">为什么</span>
          <p>{step.why}</p>
        </div>
        <div className="narr-meta">
          <span className="rfc-chip">§ {step.rfc}</span>
          {step.note && <span className="note-chip">要点：{step.note}</span>}
        </div>
      </div>

      {/* 4-in-1 Mode Tabs */}
      <div className="insp-tabs">
        <button type="button" className={tab === 'stack' ? 'active' : ''} onClick={() => setTab('stack')}>
          <Layers size={14} /> 协议栈封装
        </button>
        <button type="button" className={tab === 'hex' ? 'active' : ''} onClick={() => setTab('hex')}>
          <Binary size={14} /> Hex / Bit 视图
        </button>
        <button type="button" className={tab === 'lab' ? 'active' : ''} onClick={() => setTab('lab')}>
          <Edit3 size={14} /> 交互改包实验
          {editableFields.length > 0 && <span className="tab-dot">{editableFields.length}</span>}
        </button>
        <button type="button" className={tab === 'diff' ? 'active' : ''} onClick={() => setTab('diff')}>
          <GitCompare size={14} /> 异常 Diff
          {anomalyFields.length > 0 && <span className="tab-dot warn">{anomalyFields.length}</span>}
        </button>
      </div>

      {/* Layer selector bar (OSI encapsulation stack visual) */}
      {(tab === 'stack' || tab === 'hex') && (
        <div className="encap-bar">
          {step.layers.map((layer) => (
            <button
              key={layer.id}
              type="button"
              className={`encap-chip ${activeLayer?.id === layer.id ? 'active' : ''}`}
              style={{ borderColor: activeLayer?.id === layer.id ? layer.color : undefined }}
              onClick={() => {
                setSelectedLayerId(layer.id);
                setHoverFieldId(null);
              }}
            >
              <span className="encap-dot" style={{ background: layer.color }} />
              <span className="encap-osi">{layer.osi}</span>
              <span>{layer.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: Stack & Field Inspector */}
      {tab === 'stack' && activeLayer && (
        <div className="field-list">
          {activeLayer.fields.map((f) => (
            <div
              key={f.id}
              className={`field-card ${f.isAnomaly ? 'anomaly' : ''} ${hoverFieldId === f.id ? 'hover' : ''}`}
              onMouseEnter={() => setHoverFieldId(f.id)}
              onMouseLeave={() => setHoverFieldId(null)}
            >
              <div className="field-head">
                <div className="field-title">
                  <span className="field-name">{f.name}</span>
                  <span className="field-bits">{getFieldBitRangeLabel(f)} · {f.bitLength}b</span>
                  {f.critical && <span className="field-flag">关键</span>}
                  {f.isAnomaly && <span className="field-flag bad">异常</span>}
                </div>
                <code className="field-val">{f.displayValue}</code>
              </div>
              <p className="field-desc">{f.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: Interactive Hex / Bit View */}
      {tab === 'hex' && activeLayer && (
        <div className="hex-lab">
          <div className="hex-split">
            <div className="hex-grid-wrap">
              <div className="hex-subhead">字节视图（Hover 高亮字段 ↔ 字节）</div>
              <div className="hex-grid">
                {Array.from(activeBytes).map((b, idx) => {
                  const inHover = hoverRange && idx >= hoverRange.start && idx <= hoverRange.end;
                  const matchingField = activeLayer.fields.find((f) => {
                    const r = fieldByteRange(f);
                    return idx >= r.start && idx <= r.end;
                  });
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`hex-byte ${inHover ? 'hi' : ''} ${matchingField?.isAnomaly ? 'bad' : ''}`}
                      onMouseEnter={() => matchingField && setHoverFieldId(matchingField.id)}
                      onMouseLeave={() => setHoverFieldId(null)}
                      title={`Byte ${idx}: ${byteToBin(b)}${matchingField ? ` · ${matchingField.name}` : ''}`}
                    >
                      <span className="hb-idx">{idx.toString().padStart(2, '0')}</span>
                      <span className="hb-val">{b.toString(16).toUpperCase().padStart(2, '0')}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bit-detail">
              <div className="hex-subhead">位级展开 (Bit Detail)</div>
              {hoveredField ? (
                <div className="bit-card">
                  <div className="bit-name">{hoveredField.name}</div>
                  <div className="bit-range">
                    {getFieldBitRangeLabel(hoveredField)}（共 {hoveredField.bitLength} bits）
                  </div>
                  <code className="bit-val">{hoveredField.displayValue}</code>
                  <p>{hoveredField.description}</p>
                  {hoverRange && (
                    <div className="bit-bins">
                      {Array.from(activeBytes.slice(hoverRange.start, hoverRange.end + 1)).map((b, i) => (
                        <div key={i} className="bit-bin-row">
                          <span>B{hoverRange.start + i}</span>
                          <code>{byteToBin(b)}</code>
                          <span>0x{b.toString(16).toUpperCase().padStart(2, '0')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bit-hint">鼠标移到左侧任意字节或下方字段即可查看 8-bit 二进制展开。</div>
              )}
              <div className="bit-field-chips">
                {activeLayer.fields.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`bf-chip ${hoverFieldId === f.id ? 'active' : ''}`}
                    onMouseEnter={() => setHoverFieldId(f.id)}
                    onMouseLeave={() => setHoverFieldId(null)}
                  >
                    {f.shortName || f.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Interactive Packet Crafting / Edit Lab */}
      {tab === 'lab' && (
        <div className="lab-wrap">
          {editableFields.length === 0 ? (
            <div className="insp-empty">当前步骤没有可编辑实验字段，请切换到核心协议的请求/握手步骤（如 ARP Request、TCP SYN、DNS Query、ICMP Echo）。</div>
          ) : (
            <>
              <div className="lab-head">
                <span>修改关键字段，实时模拟协议栈反应：</span>
                <button type="button" className="btn-ghost" onClick={() => setEditedValues({})}>
                  <RotateCcw size={13} /> 重置
                </button>
              </div>
              <div className="lab-fields">
                {editableFields.map(({ layer, field }) => {
                  const key = `${layer.id}:${field.id}`;
                  const currentVal = editedValues[key] ?? field.value;
                  return (
                    <div key={key} className="lab-field">
                      <label>
                        <span className="lab-osi" style={{ background: layer.color }}>{layer.osi}</span>
                        <strong>{field.name}</strong>
                        <small>{field.description}</small>
                      </label>
                      {field.editType === 'select' && field.options ? (
                        <select
                          value={currentVal}
                          onChange={(e) => setEditedValues((prev) => ({ ...prev, [key]: e.target.value }))}
                        >
                          {field.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.editType === 'number' ? 'number' : 'text'}
                          min={field.min}
                          max={field.max}
                          value={currentVal}
                          onChange={(e) => setEditedValues((prev) => ({ ...prev, [key]: e.target.value }))}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="lab-results">
                {labResults.length === 0 ? (
                  <div className="lab-ok">
                    <CheckCircle2 size={16} /> 暂无异常规则触发，参数合法。
                  </div>
                ) : (
                  labResults.map(({ rule, val, triggered }) => (
                    <div key={rule.id} className={`lab-outcome ${triggered ? rule.severity : 'idle'}`}>
                      <div className="lo-head">
                        {triggered ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                        <strong>{triggered ? rule.title : `正常 (${rule.fieldId} = ${val})`}</strong>
                        {triggered && <span className="lo-resp">{rule.responseLabel}</span>}
                      </div>
                      {triggered && (
                        <>
                          <p>{rule.explanation}</p>
                          {rule.verifyCommand && <code className="lo-cmd">$ {rule.verifyCommand}</code>}
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: Normal vs Anomaly Diff */}
      {tab === 'diff' && (
        <div className="diff-wrap">
          {anomalyFields.length === 0 ? (
            <div className="lab-ok">
              <CheckCircle2 size={16} /> 当前帧未标记异常字段。切换到故障分支（如 ARP 欺骗、SYN 丢包、MTU 黑洞、OSPF MTU 不匹配）即可查看字段级 Diff。
            </div>
          ) : (
            anomalyFields.map(({ layer, field }) => (
              <div key={`${layer.id}-${field.id}`} className="diff-card">
                <div className="diff-head">
                  <span className="lab-osi" style={{ background: layer.color }}>{layer.osi}</span>
                  <strong>{layer.name} · {field.name}</strong>
                </div>
                <div className="diff-grid">
                  <div className="diff-side expected">
                    <span className="ds-label">正常期望值</span>
                    <code>{field.expectedValue || '符合 RFC 规范'}</code>
                  </div>
                  <div className="diff-side actual">
                    <span className="ds-label">当前异常值</span>
                    <code>{field.displayValue}</code>
                  </div>
                </div>
                <p className="diff-desc">{field.description}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

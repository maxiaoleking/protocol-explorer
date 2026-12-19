import React, { useState } from 'react';
import type { ProtocolFlow } from '../types/protocol';
import { CheckCircle2, HelpCircle, Terminal, Wrench, XCircle, Eye, Search } from 'lucide-react';

interface TroubleshootingPanelProps {
  flow: ProtocolFlow;
  onJumpToStep: (idx: number) => void;
}

export const TroubleshootingPanel: React.FC<TroubleshootingPanelProps> = ({ flow, onJumpToStep }) => {
  const [challengeMode, setChallengeMode] = useState(false);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  const card = flow.troubleshooting;
  const challenge = flow.challenge;
  if (!card && !challenge) return null;

  const selectedOpt = challenge?.options.find((o) => o.id === selectedOptId);
  const revealed = !challengeMode || Boolean(selectedOpt?.correct);

  return (
    <section className="ts-panel">
      <div className="ts-head">
        <div className="ts-title">
          <Wrench size={16} />
          <span>排错手册与故障定位</span>
          {flow.badge && <span className="ts-badge">{flow.badge}</span>}
        </div>
        {challenge && (
          <button
            type="button"
            className={`btn-toggle ${challengeMode ? 'active' : ''}`}
            onClick={() => {
              setChallengeMode((v) => !v);
              setSelectedOptId(null);
              setShowHint(false);
            }}
          >
            <HelpCircle size={14} /> {challengeMode ? '退出排错挑战' : '开启排错挑战（隐藏根因）'}
          </button>
        )}
      </div>

      {/* Challenge Quiz */}
      {challenge && (challengeMode || selectedOpt) && (
        <div className="challenge-box">
          <div className="ch-prompt">{challenge.prompt}</div>
          <div className="ch-actions">
            <button type="button" className="btn-ghost" onClick={() => setShowHint((v) => !v)}>
              <Eye size={13} /> {showHint ? '隐藏提示' : '查看提示'}
            </button>
            {challenge.clueStepIndex !== undefined && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onJumpToStep(challenge.clueStepIndex!)}
              >
                <Search size={13} /> 跳转到关键帧 #{challenge.clueStepIndex + 1}
              </button>
            )}
          </div>
          {showHint && <div className="ch-hint">💡 提示：{challenge.hint}</div>}
          <div className="ch-options">
            {challenge.options.map((opt) => {
              const picked = selectedOptId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`ch-opt ${picked ? (opt.correct ? 'ok' : 'bad') : ''}`}
                  onClick={() => setSelectedOptId(opt.id)}
                >
                  {picked && (opt.correct ? <CheckCircle2 size={15} /> : <XCircle size={15} />)}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
          {selectedOpt && (
            <div className={`ch-feedback ${selectedOpt.correct ? 'ok' : 'bad'}`}>
              {selectedOpt.explanation}
            </div>
          )}
        </div>
      )}

      {/* Full Troubleshooting Card */}
      {card && revealed && (
        <div className="ts-grid">
          <div className="ts-card">
            <div className="ts-label">故障现象</div>
            <p>{card.symptom}</p>
            <div className="ts-label">根因分析</div>
            <p>{card.rootCause}</p>
          </div>
          <div className="ts-card">
            <div className="ts-label">抓包特征</div>
            <ul>
              {card.captureClues.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
            <div className="ts-label">Wireshark 过滤表达式</div>
            <code className="ts-filter">{card.wiresharkFilter}</code>
          </div>
          <div className="ts-card">
            <div className="ts-label"><Terminal size={13} /> 排查命令</div>
            <div className="ts-cmds">
              {card.cliCommands.map((cmd, i) => (
                <code key={i}>$ {cmd}</code>
              ))}
            </div>
            <div className="ts-label">修复方案</div>
            <ul>
              {card.fix.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};

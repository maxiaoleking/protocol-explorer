import React from 'react';
import type { NodeKind } from '../types/protocol';

interface DeviceIconProps {
  kind: NodeKind;
  accent?: string;
  size?: number;
}

/**
 * Crisp, concrete vector device icons styled for modern engineering dark/light themes.
 * Rendered inside SVG topology nodes (centered at 0,0).
 */
export const DeviceIcon: React.FC<DeviceIconProps> = ({ kind, accent = '#38bdf8', size = 34 }) => {
  const s = size / 32;
  return (
    <g transform={`scale(${s}) translate(-16, -16)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {kind === 'pc' && (
        <>
          <rect x="4" y="6" width="24" height="15" rx="2.5" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.8" />
          <rect x="7" y="9" width="18" height="9" rx="1" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.2" />
          <path d="M12 24h8M16 21v3" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="24" cy="18.5" r="0.9" fill="#22c55e" />
        </>
      )}
      {kind === 'phone' && (
        <>
          <rect x="9" y="3.5" width="14" height="25" rx="3" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.8" />
          <rect x="11.5" y="7" width="9" height="16" rx="1" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1" />
          <path d="M14.5 25.5h3" stroke="currentColor" strokeWidth="1.6" />
        </>
      )}
      {kind === 'switch' && (
        <>
          <rect x="3" y="10" width="26" height="12" rx="2.5" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 14h6l-1.8-1.8M24 18h-6l1.8 1.8" stroke={accent} strokeWidth="1.6" />
          <circle cx="7" cy="19" r="1.1" fill="#22c55e" />
          <circle cx="10.5" cy="19" r="1.1" fill="#22c55e" />
          <circle cx="14" cy="19" r="1.1" fill="#f59e0b" />
        </>
      )}
      {kind === 'router' && (
        <>
          <circle cx="16" cy="16" r="12" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16 7.5v5M16 19.5v5M7.5 16h5M19.5 16h5" stroke={accent} strokeWidth="1.8" />
          <path d="M14 9.5l2-2 2 2M14 22.5l2 2 2-2M9.5 14l-2 2 2 2M22.5 14l2 2-2 2" stroke={accent} strokeWidth="1.4" />
        </>
      )}
      {kind === 'firewall' && (
        <>
          <rect x="4" y="6" width="24" height="20" rx="2.5" fill="var(--node-fill)" stroke="#f97316" strokeWidth="1.8" />
          <path d="M4 12.5h24M4 19h24M12 6v6.5M20 6v6.5M8 12.5V19M16 12.5V19M24 12.5V19M12 19v7M20 19v7" stroke="#f97316" strokeOpacity="0.8" strokeWidth="1.3" />
          <path d="M16 9.5c2 2.2 2.5 4.2 0 6.5-2.5-2.3-2-4.3 0-6.5z" fill="#ef4444" fillOpacity="0.85" stroke="none" />
        </>
      )}
      {kind === 'dns' && (
        <>
          <rect x="5" y="5" width="22" height="22" rx="3" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="16" cy="16" r="7" stroke={accent} strokeWidth="1.5" />
          <path d="M9 16h14M16 9c2.2 2.5 2.2 11.5 0 14M16 9c-2.2 2.5-2.2 11.5 0 14" stroke={accent} strokeWidth="1.1" />
        </>
      )}
      {kind === 'server' && (
        <>
          <rect x="6" y="4" width="20" height="7" rx="1.8" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.7" />
          <rect x="6" y="12.5" width="20" height="7" rx="1.8" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.7" />
          <rect x="6" y="21" width="20" height="7" rx="1.8" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="10" cy="7.5" r="1.2" fill="#22c55e" />
          <circle cx="10" cy="16" r="1.2" fill={accent} />
          <circle cx="10" cy="24.5" r="1.2" fill="#22c55e" />
          <path d="M15 7.5h7M15 16h7M15 24.5h7" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.4" />
        </>
      )}
      {kind === 'lb' && (
        <>
          <rect x="5" y="6" width="22" height="20" rx="3" fill="var(--node-fill)" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9 16h5M14 16l5-5h4M14 16l5 5h4M14 16h9" stroke={accent} strokeWidth="1.7" />
          <circle cx="9" cy="16" r="1.7" fill={accent} stroke="none" />
        </>
      )}
      {kind === 'ap' && (
        <>
          <path d="M7 13a12 12 0 0 1 18 0M10.5 16.5a7.5 7.5 0 0 1 11 0" stroke={accent} strokeWidth="1.8" />
          <circle cx="16" cy="20" r="2.2" fill={accent} stroke="none" />
          <path d="M16 22.2v5M12 27h8" stroke="currentColor" strokeWidth="1.8" />
        </>
      )}
      {kind === 'cloud' && (
        <>
          <path
            d="M9.5 23h13.2a4.8 4.8 0 0 0 .8-9.5A6.5 6.5 0 0 0 11 11.4 5 5 0 0 0 9.5 23z"
            fill="var(--node-fill)"
            stroke={accent}
            strokeWidth="1.8"
          />
        </>
      )}
    </g>
  );
};

export type OsiLayer = 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7';

export type NodeKind =
  | 'pc'
  | 'phone'
  | 'switch'
  | 'router'
  | 'firewall'
  | 'dns'
  | 'server'
  | 'lb'
  | 'ap'
  | 'cloud';

export type LinkStatus = 'up' | 'down' | 'blocked' | 'degraded' | 'encrypted';

export type StepKind =
  | 'handshake'
  | 'data'
  | 'ack'
  | 'control'
  | 'error'
  | 'timeout'
  | 'drop'
  | 'retransmit'
  | 'rst'
  | 'encrypted';

export interface TopoNode {
  id: string;
  label: string;
  sub?: string;
  kind: NodeKind;
  x: number; // 0..900 logical viewBox
  y: number; // 0..340 logical viewBox
  ip?: string;
  mac?: string;
  role?: string;
}

export interface TopoLink {
  id: string;
  a: string;
  b: string;
  label?: string;
  status?: LinkStatus;
  bandwidth?: string;
}

export interface FieldOption {
  label: string;
  value: string;
  hint?: string;
}

export interface PacketField {
  id: string;
  name: string;
  shortName?: string;
  /** Bit offset relative to the start of THIS layer (0-based) */
  bitOffset: number;
  /** Length in bits (must be >= 1) */
  bitLength: number;
  /** Raw/editable value (e.g. "64", "0x0002", "192.168.1.10", "SYN") */
  value: string;
  /** Human-friendly decoded value */
  displayValue: string;
  /** Detailed explanation shown on hover/select */
  description: string;
  rfc?: string;
  editable?: boolean;
  editType?: 'number' | 'select' | 'text' | 'flags';
  min?: number;
  max?: number;
  options?: FieldOption[];
  critical?: boolean;
  /** Optional raw hex override for this field when encoding bytes */
  hexHint?: string;
  /** Flag when this field differs from a normal reference frame */
  isAnomaly?: boolean;
  /** Normal value for side-by-side Diff mode */
  expectedValue?: string;
}

export interface PacketLayer {
  id: string;
  osi: OsiLayer;
  name: string;
  color: string;
  headerBits: number;
  fields: PacketField[];
  /** Explicit wire bytes in hex (space-separated) for exact Hex/Bit view; auto-synthesized if omitted */
  rawHex?: string;
}

export interface InteractiveOutcome {
  id: string;
  fieldId: string;
  layerId: string;
  /** Simple condition matcher evaluated in Packet Lab */
  when: 'eq' | 'neq' | 'lt' | 'gt' | 'contains';
  targetValue: string;
  severity: 'ok' | 'warn' | 'error';
  title: string;
  explanation: string;
  /** Simulated packet response label */
  responseLabel: string;
  /** Suggested real-world troubleshooting command */
  verifyCommand?: string;
}

export interface FlowStep {
  id: string;
  label: string;
  kind: StepKind;
  from: string;
  to: string;
  path?: string[];
  /** Optional normalized position (0..1) where packet drops/stops */
  dropAt?: number;
  /** Optional extra targets for L2 broadcast fan-out animation (e.g. ARP Request flooding) */
  broadcastTargets?: string[];
  /** Simulated RTT/timestamp label, e.g. "0.000 ms" */
  timeLabel?: string;
  /** Plain-language summary of what this step does */
  summary: string;
  /** Causal explanation: why this step exists */
  why: string;
  /** RFC reference, e.g. "RFC 9293 §3.5" */
  rfc: string;
  /** Optional node state transitions */
  stateChanges?: Record<string, string>;
  /** OSI stack layers (outermost L2 first -> innermost L7 last) */
  layers: PacketLayer[];
  /** Optional link overrides while this step is active */
  linkOverrides?: Record<string, LinkStatus>;
  /** Key takeaway badge */
  note?: string;
}

export interface TroubleshootingCard {
  symptom: string;
  captureClues: string[];
  rootCause: string;
  cliCommands: string[];
  wiresharkFilter: string;
  fix: string[];
}

export interface ChallengeQuestion {
  prompt: string;
  hint: string;
  options: {
    id: string;
    label: string;
    correct: boolean;
    explanation: string;
  }[];
  /** Optional step index where the decisive clue lives */
  clueStepIndex?: number;
}

export interface ProtocolFlow {
  id: string;
  title: string;
  kind: 'normal' | 'fault';
  severity?: 'warning' | 'critical';
  badge?: string;
  description: string;
  steps: FlowStep[];
  troubleshooting?: TroubleshootingCard;
  challenge?: ChallengeQuestion;
  /** Reference flow ID for Diff comparison */
  diffAgainstFlowId?: string;
  /** Interactive field-edit simulation rules */
  labRules?: InteractiveOutcome[];
}

export interface ProtocolSpec {
  id: string;
  name: string;
  shortName: string;
  layerGroup: 'L2 链路层' | 'L3 网络层' | 'L4 传输层' | 'L7 应用与安全' | '路由与高可用';
  osi: OsiLayer[];
  accent: string;
  rfcs: { no: string; title: string }[];
  defaultPort?: string;
  summary: string;
  keyConcepts: string[];
  nodes: TopoNode[];
  links: TopoLink[];
  flows: ProtocolFlow[];
  /** Mark true for curated protocols verified by unit tests */
  curated: boolean;
}

export interface LegacyCaptureSummary {
  id: string;
  name: string;
  family: string;
  file: string;
  rel: string;
  md5: string;
  accent: string;
  summary: string;
  stepCount: number;
  nodeCount: number;
  nodes: { id: string; label: string; sub?: string; cls?: string; x: number; y: number }[];
  links: [string, string][];
  steps: {
    label: string;
    from: string;
    to: string;
    path?: string[];
    kind?: string;
    kindName?: string;
    summary?: string;
    why?: string;
    rfc?: string;
    desc?: string;
    note?: string;
    layers?: { layer: string; fields: [string, string][] }[];
  }[];
}

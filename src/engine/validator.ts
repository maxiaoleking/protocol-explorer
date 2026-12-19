import type { InteractiveOutcome, PacketField, ProtocolSpec } from '../types/protocol';

export interface ValidationIssue {
  protocolId: string;
  flowId?: string;
  stepId?: string;
  layerId?: string;
  severity: 'error' | 'warning';
  message: string;
}

/**
 * Validates structural and RFC-layout invariants of a ProtocolSpec:
 * - Unique node IDs, link endpoints exist
 * - At least one normal flow and >= 1 fault flow for curated protocols
 * - Curated fault flows include troubleshooting card and challenge
 * - Every step's from/to/path reference valid node IDs
 * - Every layer's fields fit inside headerBits without overlaps
 * - Every curated step cites an RFC/IEEE standard
 */
export function validateProtocolSpec(spec: ProtocolSpec): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const nodeIds = new Set<string>();

  for (const n of spec.nodes) {
    if (nodeIds.has(n.id)) {
      issues.push({
        protocolId: spec.id,
        severity: 'error',
        message: `Duplicate node id "${n.id}"`,
      });
    }
    nodeIds.add(n.id);
  }

  for (const l of spec.links) {
    if (!nodeIds.has(l.a) || !nodeIds.has(l.b)) {
      issues.push({
        protocolId: spec.id,
        severity: 'error',
        message: `Link "${l.id}" references unknown node(s): ${l.a} <-> ${l.b}`,
      });
    }
  }

  const normalFlows = spec.flows.filter((f) => f.kind === 'normal');
  const faultFlows = spec.flows.filter((f) => f.kind === 'fault');
  if (normalFlows.length === 0) {
    issues.push({
      protocolId: spec.id,
      severity: 'error',
      message: 'Protocol must define at least one normal flow',
    });
  }
  if (spec.curated && faultFlows.length === 0) {
    issues.push({
      protocolId: spec.id,
      severity: 'error',
      message: 'Curated protocol must define at least one fault flow',
    });
  }

  const flowIds = new Set<string>();
  for (const flow of spec.flows) {
    if (flowIds.has(flow.id)) {
      issues.push({
        protocolId: spec.id,
        flowId: flow.id,
        severity: 'error',
        message: `Duplicate flow id "${flow.id}"`,
      });
    }
    flowIds.add(flow.id);

    if (flow.steps.length === 0) {
      issues.push({
        protocolId: spec.id,
        flowId: flow.id,
        severity: 'error',
        message: 'Flow has no steps',
      });
    }

    if (spec.curated && flow.kind === 'fault') {
      if (!flow.troubleshooting) {
        issues.push({
          protocolId: spec.id,
          flowId: flow.id,
          severity: 'error',
          message: 'Fault flow missing troubleshooting card',
        });
      }
      if (!flow.challenge) {
        issues.push({
          protocolId: spec.id,
          flowId: flow.id,
          severity: 'warning',
          message: 'Fault flow missing interactive challenge question',
        });
      } else if (!flow.challenge.options.some((o) => o.correct)) {
        issues.push({
          protocolId: spec.id,
          flowId: flow.id,
          severity: 'error',
          message: 'Challenge question has no correct option',
        });
      }
    }

    for (const step of flow.steps) {
      if (!nodeIds.has(step.from) || !nodeIds.has(step.to)) {
        issues.push({
          protocolId: spec.id,
          flowId: flow.id,
          stepId: step.id,
          severity: 'error',
          message: `Step references unknown endpoint node(s): ${step.from} -> ${step.to}`,
        });
      }
      if (step.path) {
        for (const p of step.path) {
          if (!nodeIds.has(p)) {
            issues.push({
              protocolId: spec.id,
              flowId: flow.id,
              stepId: step.id,
              severity: 'error',
              message: `Step path references unknown node "${p}"`,
            });
          }
        }
      }
      if (spec.curated && !step.rfc.trim()) {
        issues.push({
          protocolId: spec.id,
          flowId: flow.id,
          stepId: step.id,
          severity: 'error',
          message: 'Curated step missing RFC/IEEE citation',
        });
      }
      for (const layer of step.layers) {
        if (layer.headerBits <= 0) {
          issues.push({
            protocolId: spec.id,
            flowId: flow.id,
            stepId: step.id,
            layerId: layer.id,
            severity: 'error',
            message: `Layer "${layer.name}" has invalid headerBits=${layer.headerBits}`,
          });
        }
        const sorted = [...layer.fields].sort((a, b) => a.bitOffset - b.bitOffset);
        let cursor = 0;
        for (const f of sorted) {
          if (f.bitLength <= 0) {
            issues.push({
              protocolId: spec.id,
              flowId: flow.id,
              stepId: step.id,
              layerId: layer.id,
              severity: 'error',
              message: `Field "${f.name}" has non-positive bitLength=${f.bitLength}`,
            });
          }
          if (f.bitOffset < cursor) {
            issues.push({
              protocolId: spec.id,
              flowId: flow.id,
              stepId: step.id,
              layerId: layer.id,
              severity: 'error',
              message: `Field "${f.name}" overlaps previous field at bit ${f.bitOffset} (expected >= ${cursor})`,
            });
          }
          const end = f.bitOffset + f.bitLength;
          if (end > layer.headerBits) {
            issues.push({
              protocolId: spec.id,
              flowId: flow.id,
              stepId: step.id,
              layerId: layer.id,
              severity: 'error',
              message: `Field "${f.name}" exceeds layer headerBits (${end} > ${layer.headerBits})`,
            });
          }
          cursor = Math.max(cursor, end);
        }
      }
    }
  }

  return issues;
}

/** Evaluate interactive packet lab rules when a user edits a field value. */
export function evaluateLabRule(
  rule: InteractiveOutcome,
  editedValue: string,
): boolean {
  const actual = editedValue.trim();
  const target = rule.targetValue.trim();
  switch (rule.when) {
    case 'eq':
      return actual.toLowerCase() === target.toLowerCase();
    case 'neq':
      return actual.toLowerCase() !== target.toLowerCase();
    case 'lt':
      return Number(actual) < Number(target);
    case 'gt':
      return Number(actual) > Number(target);
    case 'contains':
      return actual.toLowerCase().includes(target.toLowerCase());
  }
}

export function getFieldBitRangeLabel(f: PacketField): string {
  const end = f.bitOffset + f.bitLength - 1;
  return f.bitLength === 1 ? `bit ${f.bitOffset}` : `bits ${f.bitOffset}–${end}`;
}

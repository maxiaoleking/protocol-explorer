import { describe, expect, it } from 'vitest';
import { CURATED_PROTOCOLS } from '../data/protocols';
import { validateProtocolSpec, evaluateLabRule } from '../engine/validator';
import { getLayerBytes, internetChecksum, parseHex, hex16, formatHex } from '../engine/bytes';

describe('Curated protocol specifications', () => {
  it('defines at least 7 curated protocols covering L2-L7 and routing', () => {
    expect(CURATED_PROTOCOLS.length).toBeGreaterThanOrEqual(7);
  });

  for (const proto of CURATED_PROTOCOLS) {
    it(`passes strict RFC/schema validation for ${proto.shortName} (${proto.id})`, () => {
      const issues = validateProtocolSpec(proto);
      const errors = issues.filter((i) => i.severity === 'error');
      expect(errors, JSON.stringify(errors, null, 2)).toEqual([]);
    });

    it(`synthesizes non-empty valid wire bytes for every layer of ${proto.shortName}`, () => {
      for (const flow of proto.flows) {
        for (const step of flow.steps) {
          for (const layer of step.layers) {
            const bytes = getLayerBytes(layer);
            expect(bytes.length).toBe(Math.max(1, Math.ceil(layer.headerBits / 8)));
          }
        }
      }
    });
  }
});

describe('Byte & checksum utilities', () => {
  it('computes RFC 1071 IPv4 header checksum accurately', () => {
    // Classic RFC 1071 example IPv4 header with checksum zeroed out -> 0xB861
    const raw = parseHex('45 00 00 73 00 00 40 00 40 11 00 00 c0 a8 00 01 c0 a8 00 c7');
    expect(hex16(internetChecksum(raw))).toBe('0xB861');
    // Inserting checksum yields 0x0000
    raw[10] = 0xb8;
    raw[11] = 0x61;
    expect(internetChecksum(raw)).toBe(0);
    expect(formatHex(raw.slice(10, 12))).toBe('B8 61');
  });

  it('evaluates Packet Lab rules accurately', () => {
    const rule = {
      id: 'ttl-test',
      layerId: 'ip',
      fieldId: 'ttl',
      when: 'lt' as const,
      targetValue: '2',
      severity: 'error' as const,
      title: 'TTL too low',
      explanation: 'Drops at first hop',
      responseLabel: 'ICMP Time Exceeded',
    };
    expect(evaluateLabRule(rule, '1')).toBe(true);
    expect(evaluateLabRule(rule, '0')).toBe(true);
    expect(evaluateLabRule(rule, '64')).toBe(false);
  });
});

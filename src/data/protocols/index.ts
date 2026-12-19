import type { ProtocolSpec } from '../../types/protocol';
import { arpProtocol } from './arp';
import { vlanStpProtocol } from './vlanStp';
import { lacpProtocol } from './lacp';
import { icmpProtocol } from './icmp';
import { ipv6NdpProtocol } from './ipv6Ndp';
import { natProtocol } from './nat';
import { tcpProtocol } from './tcp';
import { udpProtocol } from './udp';
import { dnsProtocol } from './dns';
import { dhcpProtocol } from './dhcp';
import { httpTlsProtocol } from './httpTls';
import { ipsecProtocol } from './ipsec';
import { ospfProtocol } from './ospf';
import { bgpProtocol } from './bgp';
import { vrrpProtocol } from './vrrp';

export const CURATED_PROTOCOLS: ProtocolSpec[] = [
  arpProtocol,
  vlanStpProtocol,
  lacpProtocol,
  icmpProtocol,
  ipv6NdpProtocol,
  natProtocol,
  tcpProtocol,
  udpProtocol,
  dnsProtocol,
  dhcpProtocol,
  httpTlsProtocol,
  ipsecProtocol,
  ospfProtocol,
  bgpProtocol,
  vrrpProtocol,
];

import dns from 'node:dns/promises';
import net from 'node:net';
import { env } from '../env.js';

export class UnsafeUrlError extends Error {}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const l = ip.toLowerCase();
  if (l.startsWith('::ffff:')) return isPrivateIp(l.slice(7));
  return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80');
}

/**
 * Validates the outbound target. With BLOCK_PRIVATE_HOSTS=true, hostnames that resolve to
 * loopback/private/link-local addresses are refused. (Resolution happens before the request,
 * so a hardened hosted deployment should additionally restrict egress at the network layer.)
 */
export async function assertSafeUrl(raw: string): Promise<void> {
  const url = new URL(raw);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new UnsafeUrlError('Only http(s) agent URLs are allowed');
  }
  if (!env.blockPrivateHosts) return;
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (addrs.some((a) => isPrivateIp(a.address))) {
    throw new UnsafeUrlError('Agent URL resolves to a private or loopback address, which is blocked on this server');
  }
}

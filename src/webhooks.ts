import { createHmac, timingSafeEqual } from 'node:crypto';

export interface WebhookVerifyOptions {
  /** Set false only for an explicitly unsigned legacy subscription. */
  enableVerification?: boolean;
  secret?: string;
}

/** Verify the original request bytes before parsing JSON. */
export function verifyWebhookSignature(
  body: string | Uint8Array,
  headers: Record<string, string | string[] | undefined>,
  opts?: WebhookVerifyOptions,
): boolean {
  if (opts?.enableVerification === false) return true;
  if (!opts?.secret) return false;

  const values = new Map<string, string>();
  for (const [name, value] of Object.entries(headers)) {
    const key = name.toLowerCase();
    if (!['x-geliver-timestamp', 'x-geliver-delivery-id', 'x-geliver-signature'].includes(key)) continue;
    if (typeof value !== 'string' || values.has(key)) return false;
    values.set(key, value);
  }
  const timestamp = values.get('x-geliver-timestamp');
  const deliveryId = values.get('x-geliver-delivery-id');
  const signature = values.get('x-geliver-signature');
  if (!timestamp || !/^[+-]?[0-9]+$/.test(timestamp) || !deliveryId) return false;
  if (Math.abs(Number(timestamp) - Math.floor(Date.now() / 1000)) > 300) return false;
  if (!signature || signature.length !== 67 || !/^v1=[a-fA-F0-9]{64}$/.test(signature)) return false;

  const expected = createHmac('sha256', opts.secret)
    .update(timestamp + '.' + deliveryId + '.')
    .update(body)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature.slice(3), 'hex'));
}

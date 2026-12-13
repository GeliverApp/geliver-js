import { GeliverError, ResponseEnvelope } from './types.js';

export type HeadersInitLike = Record<string, string>;

export interface ClientOptions {
  baseUrl?: string; // default: https://api.geliver.io/api/v1
  token: string;
  timeoutMs?: number; // default: 30000
  maxRetries?: number; // default: 2
  userAgent?: string;
  transport?: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
}

const DEFAULT_BASE_URL = 'https://api.geliver.io/api/v1';
// Keep in sync with js/package.json version
const SDK_VERSION = '2.0.2';
const DEFAULT_USER_AGENT = `geliver-js/${SDK_VERSION}`;

export class HttpClient {
  readonly baseUrl: string;
  readonly token: string;
  readonly timeoutMs: number;
  readonly maxRetries: number;
  readonly userAgent?: string;
  readonly transport: (input: RequestInfo, init?: RequestInit) => Promise<Response>;

  constructor(opts: ClientOptions) {
    this.baseUrl = (opts.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
    this.token = opts.token;
    this.timeoutMs = opts.timeoutMs ?? 30000;
    this.maxRetries = opts.maxRetries ?? 2;
    // In browsers and some edge runtimes, setting `User-Agent` is forbidden.
    // Only set a default in Node-like environments; users can always override via opts.userAgent.
    const p = (globalThis as any).process;
    const isNode = !!(p && p.versions && p.versions.node);
    this.userAgent = opts.userAgent ?? (isNode ? DEFAULT_USER_AGENT : undefined);
    this.transport = opts.transport ?? (globalThis.fetch?.bind(globalThis) as any);
    if (!this.transport) {
      throw new Error('fetch is not available; provide a custom transport');
    }
  }

  private buildHeaders(extra?: HeadersInitLike): HeadersInit {
    const headers: HeadersInitLike = {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
    };
    if (this.userAgent) headers['User-Agent'] = this.userAgent;
    if (extra) Object.assign(headers, extra);
    return headers;
  }

  async request<T = any>(method: string, path: string, options: {
    query?: Record<string, any>;
    body?: any;
    headers?: HeadersInitLike;
    signal?: AbortSignal;
    keepEnvelope?: boolean;
  } = {}): Promise<T> {
    const url = new URL(this.baseUrl + path);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v === undefined || v === null) continue;
        url.searchParams.append(k, String(v));
      }
    }

    const body = options.body === undefined ? undefined : JSON.stringify(options.body);
    const headers = this.buildHeaders(options.headers);

    for (let attempt = 0; ; attempt++) {
      try {
        const { res, text } = await this.send(url.toString(), { method, headers, body }, options.signal);
        let json: any;
        try { json = text ? JSON.parse(text) : undefined; } catch { json = undefined; }

        if (!res.ok) {
          throw new GeliverError(`HTTP ${res.status}`, {
            status: res.status,
            code: json?.code,
            responseBody: json ?? text,
            additionalMessage: json?.additionalMessage,
          });
        }

        const envelope = json as ResponseEnvelope<unknown> | undefined;
        if (envelope?.result === false) {
          throw new GeliverError(envelope.message || 'API error', {
            code: envelope.code,
            responseBody: json,
            additionalMessage: envelope.additionalMessage,
          });
        }
        if (options.keepEnvelope) return (Array.isArray(json) ? { data: json } : json) as T;
        const hasPaging = envelope && (envelope.limit !== undefined || envelope.page !== undefined ||
          envelope.totalPages !== undefined || envelope.totalRows !== undefined);
        if (hasPaging) return json as T;
        return (envelope?.data ?? json) as T;
      } catch (error) {
        // A failed write may already have been processed by the server.
        if (method !== 'GET' || attempt >= this.maxRetries || options.signal?.aborted) throw error;
        if (error instanceof GeliverError) {
          if (error.status !== 429 && (error.status ?? 0) < 500) throw error;
        } else if (error instanceof Error && error.name === 'AbortError') {
          throw error;
        }
        await this.backoff(attempt + 1);
      }
    }
  }

  private async send(url: string, init: RequestInit, signal?: AbortSignal) {
    signal?.throwIfAborted();
    const controller = new AbortController();
    const abort = () => controller.abort(signal?.reason);
    signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      // A custom transport may ignore the signal while reading the body.
      const aborted = new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true });
      });
      const response = this.transport(url, { ...init, signal: controller.signal })
        .then(async res => ({ res, text: await res.text() }));
      return await Promise.race([response, aborted]);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  }

  private async backoff(attempt: number) {
    const base = 200 * Math.pow(2, attempt - 1);
    const jitter = Math.random() * 100;
    const wait = Math.min(2000, base + jitter);
    await new Promise(r => setTimeout(r, wait));
  }

  // Perform a raw request to an absolute URL using the configured transport.
  async raw(url: string, init?: RequestInit): Promise<Response> {
    const headers = new Headers(init?.headers);
    if (this.userAgent && !headers.has('User-Agent')) headers.set('User-Agent', this.userAgent);
    // The caller consumes the response stream after raw() returns.
    const timeout = AbortSignal.timeout(this.timeoutMs);
    const signal = init?.signal && AbortSignal.any ? AbortSignal.any([init.signal, timeout]) : timeout;
    return this.transport(url, { ...init, headers, signal });
  }
}

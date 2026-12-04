import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../api/push.js';

function call({ url = '/api/push?keepalive=1', method = 'GET', headers = {} } = {}) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      end(body) { resolve({ status: this.statusCode, body: body ? JSON.parse(body) : null }); },
    };
    handler({ method, url, headers, socket: { remoteAddress: `10.0.0.${Math.floor(Math.random() * 250)}` } }, res);
  });
}

describe('daily keep-alive for the Upstash device store', () => {
  const commands = [];
  beforeEach(() => {
    commands.length = 0;
    process.env.KV_REST_API_URL = 'https://store.example.upstash.io';
    process.env.KV_REST_API_TOKEN = 'token';
    delete process.env.CRON_SECRET;
    vi.stubGlobal('fetch', async (_url, init) => {
      commands.push(JSON.parse(init.body)[0]);
      return new Response(JSON.stringify({ result: 1 }), { status: 200 });
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('touches the store when Vercel Cron calls (no CRON_SECRET set)', async () => {
    const r = await call({ headers: { 'user-agent': 'vercel-cron/1.0' } });
    expect(r).toEqual({ status: 200, body: { ok: true } });
    expect(commands).toEqual(['HLEN', 'SET']);
  });

  it('works with CRON_SECRET (sent as a Bearer token), and is not mistaken for an n8n notification', async () => {
    process.env.CRON_SECRET = 'cron-secret-value';
    expect((await call({ headers: { authorization: 'Bearer cron-secret-value', 'user-agent': 'vercel-cron/1.0' } })).body).toEqual({ ok: true });
    expect((await call({ headers: { authorization: 'Bearer wrong', 'user-agent': 'vercel-cron/1.0' } })).status).toBe(401);
  });

  it('refuses callers that are not Vercel Cron, and reveals nothing', async () => {
    const r = await call({ headers: { 'user-agent': 'curl/8' } });
    expect(r.status).toBe(401);
    expect(commands).toEqual([]);
  });
});

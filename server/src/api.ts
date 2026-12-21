import {
  emptyState,
  monthlyReport,
  rankFromState,
  submitToState,
  type AggregateState,
} from '../../shared/aggregate.ts';
import {
  baselineResponse,
  loadStoredBaseline,
  type BaselineStore,
} from './baselineSync.ts';

export type StateStore = {
  load: () => Promise<AggregateState>;
  save: (state: AggregateState) => Promise<void>;
};

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'cache-control': 'no-store',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

export async function sha256(value: string): Promise<string> {
  const data = new TextEncoder().encode(`salary-rank:${value}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

const recent = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const hits = (recent.get(key) ?? []).filter((time) => now - time < windowMs);
  hits.push(now);
  recent.set(key, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > 12;
}

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export async function handleApi(
  request: Request,
  store: StateStore,
  baselineStore?: BaselineStore,
): Promise<Response> {
  const url = new URL(request.url);

  if (baselineStore && url.pathname.startsWith('/api/')) {
    await loadStoredBaseline(baselineStore);
  }

  if (baselineStore && request.method === 'GET' && url.pathname === '/api/baseline') {
    return json(baselineResponse());
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: jsonHeaders });
  }

  if (request.method === 'GET' && url.pathname === '/api/health') {
    return json({ ok: true });
  }

  if (request.method === 'GET' && url.pathname === '/api/monthly') {
    const state = await store.load();
    return json(monthlyReport(state));
  }

  if (request.method === 'POST' && (url.pathname === '/api/submissions' || url.pathname === '/api/rank')) {
    let body: unknown;
    try {
      const text = await request.text();
      if (text.length > 4000) return json({ message: '요청이 너무 커요.' }, 413);
      body = JSON.parse(text);
    } catch {
      return json({ message: '요청 형식을 확인해 주세요.' }, 400);
    }

    const deviceKey =
      body && typeof body === 'object' ? String((body as Record<string, unknown>).deviceKey ?? '') : '';

    if (url.pathname === '/api/rank') {
      const state = await store.load();
      const result = rankFromState(state, body);
      return result.ok ? json(result.result) : json({ message: result.message }, 400);
    }

    if (deviceKey.length < 8) return json({ message: '익명 기기 정보를 확인하지 못했어요.' }, 400);
    const deviceHash = await sha256(deviceKey);
    if (rateLimited(deviceHash)) {
      return json({ message: '요청이 너무 잦아요. 잠시 후 다시 시도해 주세요.' }, 429);
    }

    return serial(async () => {
      const state = (await store.load()) ?? emptyState();
      const outcome = submitToState(state, body, deviceHash);
      if (!outcome.ok) return json({ message: outcome.message }, 400);
      await store.save(outcome.state);
      return json(outcome.result);
    });
  }

  return json({ message: '찾을 수 없는 요청이에요.' }, 404);
}

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { emptyState, type AggregateState } from '../../shared/aggregate.ts';
import type { NationalBaseline } from '../../shared/baseline.ts';
import { handleApi, type StateStore } from './api.ts';
import {
  BASELINE_CHECK_INTERVAL_MS,
  loadStoredBaseline,
  syncBaseline,
  type BaselineStore,
} from './baselineSync.ts';

const dataFile = path.resolve(process.cwd(), 'server/data/aggregates.json');
const baselineFile = path.resolve(process.cwd(), 'server/data/baseline.json');
const port = Number(process.env.PORT ?? 8788);

const store: StateStore = {
  async load() {
    try {
      const text = await readFile(dataFile, 'utf8');
      const parsed = JSON.parse(text) as AggregateState;
      return {
        ...emptyState(),
        ...parsed,
        cells: parsed.cells ?? {},
        devices: parsed.devices ?? {},
      };
    } catch {
      return emptyState();
    }
  },
  async save(state) {
    await mkdir(path.dirname(dataFile), { recursive: true });
    const temp = `${dataFile}.tmp`;
    await writeFile(temp, JSON.stringify(state), 'utf8');
    await rename(temp, dataFile);
  },
};

const baselineStore: BaselineStore = {
  async load() {
    try {
      return JSON.parse(await readFile(baselineFile, 'utf8')) as NationalBaseline;
    } catch {
      return null;
    }
  },
  async save(baseline) {
    await mkdir(path.dirname(baselineFile), { recursive: true });
    const temp = `${baselineFile}.tmp`;
    await writeFile(temp, JSON.stringify(baseline, null, 2), 'utf8');
    await rename(temp, baselineFile);
  },
};

async function toRequest(req: import('node:http').IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const body = Buffer.concat(chunks);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(','));
  }
  return new Request(`http://127.0.0.1:${port}${req.url ?? '/'}`, {
    method: req.method,
    headers,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
  });
}

const server = createServer(async (req, res) => {
  try {
    const response = await handleApi(await toRequest(req), store, baselineStore);
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('[salary-rank-api]', error);
    res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ message: '집계 서버에서 오류가 발생했어요.' }));
  }
});

async function checkPublicData() {
  const result = await syncBaseline(baselineStore);
  console.log(`[baseline] ${result.lastResult}${result.lastError ? `: ${result.lastError}` : ''}`);
}

server.listen(port, () => {
  console.log(`[salary-rank-api] http://127.0.0.1:${port}`);
  void loadStoredBaseline(baselineStore).then(() => {
    if (process.env.BASELINE_SYNC === 'off') return;
    void checkPublicData();
    const timer = setInterval(() => void checkPublicData(), BASELINE_CHECK_INTERVAL_MS);
    timer.unref();
  });
});

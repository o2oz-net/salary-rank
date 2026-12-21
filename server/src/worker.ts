import { emptyState, type AggregateState } from '../../shared/aggregate.ts';
import type { NationalBaseline } from '../../shared/baseline.ts';
import { handleApi } from './api.ts';
import { loadStoredBaseline, syncBaseline, type BaselineStore } from './baselineSync.ts';

interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface Env {
  STATS: KVNamespace;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

const STATE_KEY = 'aggregate-state-v1';
const BASELINE_KEY = 'national-baseline-v1';

function baselineStore(env: Env): BaselineStore {
  return {
    async load() {
      const raw = await env.STATS.get(BASELINE_KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as NationalBaseline;
      } catch {
        return null;
      }
    },
    async save(baseline) {
      await env.STATS.put(BASELINE_KEY, JSON.stringify(baseline));
    },
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleApi(
      request,
      {
        async load() {
          const raw = await env.STATS.get(STATE_KEY);
          if (!raw) return emptyState();
          try {
            return { ...emptyState(), ...(JSON.parse(raw) as AggregateState) };
          } catch {
            return emptyState();
          }
        },
        async save(state) {
          await env.STATS.put(STATE_KEY, JSON.stringify(state));
        },
      },
      baselineStore(env),
    );
  },

  /** wrangler.toml의 cron 일정에 따라 공공데이터포털 자료를 확인합니다. */
  async scheduled(_event: unknown, env: Env, ctx: ExecutionContext): Promise<void> {
    const store = baselineStore(env);
    await loadStoredBaseline(store);
    ctx.waitUntil(syncBaseline(store));
  },
};

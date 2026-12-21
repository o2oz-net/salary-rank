import { computeRank, validateSubmission, type RankResult, type SubmissionInput } from '../../shared/ranking';
import { getDeviceKey } from './deviceKey';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export type SubmitPayload = Omit<SubmissionInput, 'deviceKey'>;

export type SubmitOutcome = {
  result: RankResult;
  synced: boolean;
};

async function postJson<T>(path: string, body: unknown, timeoutMs = 6000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = (await response.json()) as T & { message?: string };
    if (!response.ok) throw new Error(data.message || '요청을 처리하지 못했어요.');
    return data;
  } finally {
    window.clearTimeout(timer);
  }
}

export function localRank(payload: SubmitPayload): RankResult {
  const validated = validateSubmission({ ...payload, deviceKey: 'local-preview' });
  if (!validated.ok) throw new Error(validated.message);
  return computeRank(validated.value, () => undefined);
}

export async function submitSalary(payload: SubmitPayload): Promise<SubmitOutcome> {
  const deviceKey = await getDeviceKey();
  try {
    const result = await postJson<RankResult>('/api/submissions', { ...payload, deviceKey });
    return { result, synced: true };
  } catch (error) {
    if (error instanceof Error && /입력|선택|총보상|연차/.test(error.message)) throw error;
    return { result: localRank(payload), synced: false };
  }
}

export type MonthlyReport = {
  totalSubmissions: number;
  updatedAt: string;
  months: Array<{
    month: string;
    categories: Array<{
      categoryId: string;
      name: string;
      emoji: string;
      count: number;
      median: number | null;
    }>;
  }>;
};

export async function fetchMonthlyReport(): Promise<MonthlyReport | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${API_BASE}/api/monthly`, { signal: controller.signal });
    if (!response.ok) return null;
    return (await response.json()) as MonthlyReport;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

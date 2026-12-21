import {
  applyNationalBaseline,
  getNationalBaseline,
  isValidBaseline,
  type NationalBaseline,
} from '../../shared/baseline';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const CACHE_KEY = 'salary-rank.national-baseline.v1';

const listeners = new Set<() => void>();

export function subscribeBaseline(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) listener();
}

function readCache(): NationalBaseline | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return isValidBaseline(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(baseline: NationalBaseline) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(baseline));
  } catch {
    // 저장할 수 없어도 이번 실행에서는 메모리의 기준 분포를 사용합니다.
  }
}

/**
 * 마지막으로 검증된 기준 분포를 먼저 적용하고, 집계 서버에 저장된 분포를 받아 갱신합니다.
 * 서버에 연결하지 못하면 저장된 분포 또는 앱에 포함된 분포를 계속 사용합니다.
 */
export async function refreshNationalBaseline(): Promise<void> {
  const cached = readCache();
  if (cached && applyNationalBaseline(cached)) notify();

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(`${API_BASE}/api/baseline`, { signal: controller.signal });
    if (!response.ok) return;
    const remote = (await response.json()) as unknown;
    if (!isValidBaseline(remote)) return;
    if (remote.incomeYear < getNationalBaseline().incomeYear) return;
    if (applyNationalBaseline(remote)) {
      writeCache(getNationalBaseline());
      notify();
    }
  } catch {
    // 기존 기준 분포를 유지합니다.
  } finally {
    window.clearTimeout(timer);
  }
}

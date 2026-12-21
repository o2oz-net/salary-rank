import { User } from '@apps-in-toss/web-framework';
import { appStorage } from './storage';

const KEY = 'salary-rank.device-key.v1';
let cached: string | null = null;

function randomKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `local-${crypto.randomUUID()}`;
  return `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** 중복 제출을 막기 위한 익명 키. 이름·연락처와 연결하지 않습니다. */
export async function getDeviceKey(): Promise<string> {
  if (cached) return cached;
  const stored = await appStorage.getItem(KEY);
  if (stored && stored.length >= 8) {
    cached = stored;
    return stored;
  }

  try {
    if (User.getAnonymousKey.isSupported()) {
      const result = await User.getAnonymousKey();
      if (result && typeof result === 'object' && result.type === 'HASH' && result.hash) {
        cached = result.hash;
        await appStorage.setItem(KEY, cached);
        return cached;
      }
    }
  } catch {
    // 토스 밖에서는 기기 로컬 키를 사용합니다.
  }

  cached = randomKey();
  await appStorage.setItem(KEY, cached);
  return cached;
}

import type { RankResult } from '../../shared/ranking';
import type { SubmitPayload } from './api';
import { appStorage } from './storage';

export type SavedResult = {
  input: SubmitPayload;
  result: RankResult;
  synced: boolean;
  savedAt: number;
};

const RESULT_KEY = 'salary-rank.last-result.v1';
const STICKER_KEY = 'salary-rank.tax-stickers.v1';
const CONSENT_KEY = 'salary-rank.privacy-ack.v1';

let memoryResult: SavedResult | null = null;

export function setCurrentResult(value: SavedResult): void {
  memoryResult = value;
  void appStorage.setItem(RESULT_KEY, JSON.stringify(value));
}

export function getCurrentResult(): SavedResult | null {
  return memoryResult;
}

export async function restoreResult(): Promise<SavedResult | null> {
  if (memoryResult) return memoryResult;
  const raw = await appStorage.getItem(RESULT_KEY);
  if (!raw) return null;
  try {
    memoryResult = JSON.parse(raw) as SavedResult;
    return memoryResult;
  } catch {
    return null;
  }
}

export async function loadStickers(): Promise<string[]> {
  const raw = await appStorage.getItem(STICKER_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export async function saveStickers(ids: string[]): Promise<void> {
  await appStorage.setItem(STICKER_KEY, JSON.stringify(ids));
}

export async function hasAcknowledgedPrivacy(): Promise<boolean> {
  return (await appStorage.getItem(CONSENT_KEY)) === '1';
}

export async function acknowledgePrivacy(): Promise<void> {
  await appStorage.setItem(CONSENT_KEY, '1');
}

/**
 * 광고 배치 원칙
 * - 배너: 사용자가 머무는 화면의 콘텐츠 아래. 화면당 1개, 버튼과 간격을 둠.
 * - 전면광고: 등수 결과를 충분히 본 뒤, 사용자가 상세 화면으로 이동할 때만.
 *   이동 버튼에 광고가 나올 수 있음을 미리 알리고, 세션당 1회·10분 간격으로 제한.
 * - 입력 중, 등수 공개 연출 중, 공유 중, 앱 시작·종료 시에는 전면광고를 띄우지 않음.
 */

function resolveAdGroupId(envValue: string | undefined, placeholder: string): string {
  const trimmed = envValue?.trim();
  return trimmed || placeholder;
}

export const AD_GROUPS = {
  banner: resolveAdGroupId(import.meta.env.VITE_AD_GROUP_BANNER, 'REPLACE_BANNER_AD_GROUP_ID'),
  interstitial: resolveAdGroupId(
    import.meta.env.VITE_AD_GROUP_INTERSTITIAL,
    'REPLACE_INTERSTITIAL_AD_GROUP_ID',
  ),
} as const;

export function isAdGroupReady(adGroupId: string): boolean {
  return Boolean(adGroupId) && !adGroupId.startsWith('REPLACE_');
}

/** 결과를 본 뒤 최소 이 시간이 지나야 전면광고 후보가 됩니다. */
export const RESULT_DWELL_BEFORE_INTERSTITIAL_MS = 4_000;

/** 전면광고 사이 최소 간격 */
export const INTERSTITIAL_COOLDOWN_MS = 10 * 60 * 1000;

/** 한 번의 앱 사용 중 전면광고 최대 횟수 */
export const INTERSTITIAL_MAX_PER_SESSION = 1;

export const INTERSTITIAL_NOTICE = '이동할 때 짧은 광고가 한 번 나올 수 있어요';

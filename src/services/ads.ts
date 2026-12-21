import {
  TossAds,
  loadFullScreenAd,
  showFullScreenAd,
} from '@apps-in-toss/web-framework';
import {
  AD_GROUPS,
  INTERSTITIAL_COOLDOWN_MS,
  INTERSTITIAL_MAX_PER_SESSION,
  RESULT_DWELL_BEFORE_INTERSTITIAL_MS,
  isAdGroupReady,
} from '../config/monetization';

const LAST_INTERSTITIAL_KEY = 'salary-rank.last-interstitial';

let interstitialLoaded = false;
let interstitialLoading = false;
let bannerInitialized = false;
let sessionInterstitials = 0;
let resultShownAt = 0;

function supported(check: () => boolean): boolean {
  try {
    return check();
  } catch {
    return false;
  }
}

export function markResultShown(): void {
  resultShownAt = Date.now();
}

export function preloadInterstitial(): void {
  if (!isAdGroupReady(AD_GROUPS.interstitial)) return;
  if (!supported(() => loadFullScreenAd.isSupported())) return;
  if (interstitialLoaded || interstitialLoading) return;
  try {
    interstitialLoading = true;
    loadFullScreenAd({
      options: { adGroupId: AD_GROUPS.interstitial },
      onEvent: (event) => {
        if (event.type === 'loaded') {
          interstitialLoaded = true;
          interstitialLoading = false;
        }
      },
      onError: () => {
        interstitialLoaded = false;
        interstitialLoading = false;
      },
    });
  } catch {
    interstitialLoading = false;
  }
}

function lastInterstitialAt(): number {
  try {
    return Number(window.localStorage.getItem(LAST_INTERSTITIAL_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

/** 전면광고를 실제로 띄울 수 있는 조건인지. 버튼 안내 문구도 이 값으로 결정합니다. */
export function canOfferInterstitial(): boolean {
  if (!isAdGroupReady(AD_GROUPS.interstitial)) return false;
  if (!supported(() => showFullScreenAd.isSupported() && loadFullScreenAd.isSupported())) return false;
  if (!interstitialLoaded) return false;
  if (sessionInterstitials >= INTERSTITIAL_MAX_PER_SESSION) return false;
  if (resultShownAt === 0 || Date.now() - resultShownAt < RESULT_DWELL_BEFORE_INTERSTITIAL_MS) return false;
  if (Date.now() - lastInterstitialAt() < INTERSTITIAL_COOLDOWN_MS) return false;
  return true;
}

/**
 * 결과를 확인한 사용자가 상세 화면으로 이동할 때 한 번 노출합니다.
 * 광고가 준비되지 않았거나 실패하면 기다리지 않고 바로 이동합니다.
 */
export function showTransitionInterstitial(): Promise<void> {
  if (!canOfferInterstitial()) return Promise.resolve();

  sessionInterstitials += 1;
  try {
    window.localStorage.setItem(LAST_INTERSTITIAL_KEY, String(Date.now()));
  } catch {
    // ignore
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      interstitialLoaded = false;
      preloadInterstitial();
      resolve();
    };

    try {
      showFullScreenAd({
        options: { adGroupId: AD_GROUPS.interstitial },
        onEvent: (event) => {
          if (event.type === 'dismissed' || event.type === 'failedToShow') finish();
        },
        onError: () => finish(),
      });
    } catch {
      finish();
    }
    window.setTimeout(finish, 45_000);
  });
}

export function attachBanner(target: HTMLElement, onUnavailable: () => void): (() => void) | null {
  if (!isAdGroupReady(AD_GROUPS.banner)) return null;
  if (!supported(() => TossAds.attachBanner.isSupported())) return null;

  try {
    if (!bannerInitialized && supported(() => TossAds.initialize.isSupported())) {
      TossAds.initialize({});
      bannerInitialized = true;
    }
    const slot = TossAds.attachBanner(AD_GROUPS.banner, target, {
      variant: 'card',
      callbacks: {
        onAdFailedToRender: () => onUnavailable(),
        onNoFill: () => onUnavailable(),
      },
    });
    return () => {
      try {
        slot.destroy();
      } catch {
        // ignore
      }
    };
  } catch {
    return null;
  }
}

export function bannerConfigured(): boolean {
  return isAdGroupReady(AD_GROUPS.banner) && supported(() => TossAds.attachBanner.isSupported());
}

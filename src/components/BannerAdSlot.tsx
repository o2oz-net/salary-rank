import { useEffect, useRef, useState } from 'react';
import { attachBanner, bannerConfigured } from '../services/ads';

/** 콘텐츠 아래에 두는 배너. 광고가 없거나 실패하면 빈 공간을 남기지 않습니다. */
export function BannerAdSlot() {
  const ref = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(!bannerConfigured());

  useEffect(() => {
    if (unavailable) return;
    const element = ref.current;
    if (!element) return;
    const destroy = attachBanner(element, () => setUnavailable(true));
    if (!destroy) {
      setUnavailable(true);
      return;
    }
    return destroy;
  }, [unavailable]);

  if (unavailable) return null;

  return (
    <aside className="banner-ad" aria-label="광고">
      <span className="banner-ad__label">광고</span>
      <div ref={ref} className="banner-ad__slot" />
    </aside>
  );
}

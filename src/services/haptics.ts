import { Device } from '@apps-in-toss/web-framework';

export function hapticSuccess(): void {
  try {
    void Device.triggerHaptic({ type: 'success' }).catch(() => undefined);
  } catch {
    try {
      navigator.vibrate?.(30);
    } catch {
      // 햅틱을 지원하지 않는 환경
    }
  }
}

export function hapticTap(): void {
  try {
    void Device.triggerHaptic({ type: 'tap' }).catch(() => undefined);
  } catch {
    // ignore
  }
}

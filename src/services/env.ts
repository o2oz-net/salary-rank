/** 토스 앱 WebView 안인지. 브라우저 미리보기에서는 false입니다. */
export function isTossApp(): boolean {
  try {
    const bridge = window as Window & {
      ReactNativeWebView?: unknown;
      __GRANITE_NATIVE_EMITTER?: unknown;
      __appsInToss?: unknown;
    };
    return (
      Boolean(bridge.ReactNativeWebView) ||
      Boolean(bridge.__GRANITE_NATIVE_EMITTER) ||
      Boolean(bridge.__appsInToss) ||
      /TossApp/i.test(navigator.userAgent)
    );
  } catch {
    return false;
  }
}

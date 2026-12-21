import { Storage as TossStorage } from '@apps-in-toss/web-framework';

const memory = new Map<string, string>();

function localGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function localSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}

function localRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    memory.delete(key);
  }
}

function tossAvailable(): boolean {
  try {
    const bridge = window as Window & {
      ReactNativeWebView?: unknown;
      __GRANITE_NATIVE_EMITTER?: unknown;
      __appsInToss?: unknown;
    };
    const inToss =
      Boolean(bridge.ReactNativeWebView) ||
      Boolean(bridge.__GRANITE_NATIVE_EMITTER) ||
      Boolean(bridge.__appsInToss) ||
      /TossApp/i.test(navigator.userAgent);
    return inToss && typeof TossStorage?.getItem === 'function';
  } catch {
    return false;
  }
}

function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export const appStorage = {
  async getItem(key: string): Promise<string | null> {
    const local = localGet(key);
    if (!tossAvailable()) return local;
    try {
      const remote = await timeout(TossStorage.getItem(key), 700);
      if (remote != null && remote !== '') return remote;
    } catch {
      // 브라우저에서는 로컬 저장소를 사용합니다.
    }
    return local;
  },
  async setItem(key: string, value: string): Promise<void> {
    localSet(key, value);
    if (!tossAvailable()) return;
    try {
      await timeout(TossStorage.setItem(key, value), 700);
    } catch {
      // 로컬 저장은 유지됩니다.
    }
  },
  async removeItem(key: string): Promise<void> {
    localRemove(key);
    if (!tossAvailable()) return;
    try {
      await timeout(TossStorage.removeItem(key), 700);
    } catch {
      // ignore
    }
  },
};

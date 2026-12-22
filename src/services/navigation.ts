import { closeView, graniteEvent } from '@apps-in-toss/web-framework';

export function subscribeBackEvent(handler: () => void): () => void {
  try {
    return graniteEvent.addEventListener('backEvent', {
      onEvent: handler,
      onError: () => undefined,
    });
  } catch {
    return () => undefined;
  }
}

export function subscribeHomeEvent(handler: () => void): () => void {
  try {
    return graniteEvent.addEventListener('homeEvent', {
      onEvent: handler,
      onError: () => undefined,
    });
  } catch {
    return () => undefined;
  }
}

export async function exitApp(): Promise<void> {
  try {
    await closeView();
  } catch {
    // 브라우저에서는 화면을 닫을 수 없습니다.
  }
}

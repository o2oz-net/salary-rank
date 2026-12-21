import {
  BUNDLED_BASELINE,
  applyNationalBaseline,
  buildBaselineFromCsv,
  decodePublicDataCsv,
  getNationalBaseline,
  isValidBaseline,
  parseIncomeYear,
  type NationalBaseline,
} from '../../shared/baseline.ts';

export const PUBLIC_DATA_PAGE = 'https://www.data.go.kr/data/15082063/fileData.do';
const PUBLIC_DATA_PK = '15082063';
const DOWNLOAD_INFO_URL = 'https://www.data.go.kr/tcs/dss/selectFileDataDownload.do';
const FILE_DOWNLOAD_URL = 'https://www.data.go.kr/cmm/cmm/fileDownload.do';

/** 연 1회 갱신되는 자료이므로 하루 한 번만 확인합니다. */
export const BASELINE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

export type BaselineStore = {
  load: () => Promise<NationalBaseline | null>;
  save: (baseline: NationalBaseline) => Promise<void>;
};

export type BaselineSyncStatus = {
  lastCheckedAt: string | null;
  lastResult: 'updated' | 'unchanged' | 'failed' | 'not-checked';
  lastError: string | null;
};

const status: BaselineSyncStatus = {
  lastCheckedAt: null,
  lastResult: 'not-checked',
  lastError: null,
};

let syncing: Promise<BaselineSyncStatus> | null = null;

const requestHeaders = {
  'user-agent': 'Mozilla/5.0 (compatible; salary-rank-baseline/1.0)',
  referer: PUBLIC_DATA_PAGE,
};

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 15_000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      headers: { ...requestHeaders, ...(init.headers as Record<string, string> | undefined) },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function extractDetailPk(html: string): string | null {
  const match = html.match(/fn_fileDataDown\(\s*'15082063'\s*,\s*'(uddi:[0-9a-f-]+)'/i);
  return match?.[1] ?? null;
}

export async function loadStoredBaseline(store: BaselineStore): Promise<NationalBaseline> {
  try {
    const stored = await store.load();
    if (stored && isValidBaseline(stored)) applyNationalBaseline(stored);
  } catch (error) {
    console.warn('[baseline] stored baseline unavailable', error);
  }
  return getNationalBaseline();
}

async function downloadLatest(): Promise<NationalBaseline> {
  const pageResponse = await fetchWithTimeout(PUBLIC_DATA_PAGE);
  if (!pageResponse.ok) throw new Error(`자료 페이지 응답 ${pageResponse.status}`);
  const html = await pageResponse.text();
  const incomeYear = parseIncomeYear(html);
  if (!incomeYear) throw new Error('자료 페이지에서 귀속연도를 찾지 못했어요.');
  const detailPk = extractDetailPk(html);
  if (!detailPk) throw new Error('자료 페이지에서 다운로드 식별자를 찾지 못했어요.');

  const infoResponse = await fetchWithTimeout(DOWNLOAD_INFO_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'x-requested-with': 'XMLHttpRequest',
    },
    body: new URLSearchParams({
      publicDataDetailPk: detailPk,
      publicDataPk: PUBLIC_DATA_PK,
      atchFileId: '',
      fileDetailSn: '1',
      publicDataTyCode: 'PR0051',
    }).toString(),
  });
  if (!infoResponse.ok) throw new Error(`다운로드 정보 응답 ${infoResponse.status}`);
  const info = (await infoResponse.json()) as {
    status?: boolean;
    atchFileId?: string;
    fileDetailSn?: number | string;
    dataSetFileDetailInfo?: { dataNm?: string };
  };
  if (!info.status || !info.atchFileId) throw new Error('다운로드 파일 정보를 받지 못했어요.');

  const fileName = info.dataSetFileDetailInfo?.dataNm ?? '국세청_근로소득 백분위(천분위) 자료';
  const fileUrl = `${FILE_DOWNLOAD_URL}?${new URLSearchParams({
    atchFileId: info.atchFileId,
    fileDetailSn: String(info.fileDetailSn ?? 1),
  }).toString()}`;
  const fileResponse = await fetchWithTimeout(fileUrl);
  if (!fileResponse.ok) throw new Error(`파일 응답 ${fileResponse.status}`);
  const bytes = await fileResponse.arrayBuffer();
  if (bytes.byteLength > 2_000_000) throw new Error('파일이 예상보다 커요.');

  const built = buildBaselineFromCsv(decodePublicDataCsv(bytes), {
    incomeYear,
    fileName,
    checkedAt: new Date().toISOString(),
  });
  if (!built.ok) throw new Error(built.reason);
  return built.baseline;
}

function sameDistribution(a: NationalBaseline, b: NationalBaseline): boolean {
  return (
    a.incomeYear === b.incomeYear &&
    a.fileName === b.fileName &&
    a.population === b.population &&
    JSON.stringify(a.quantiles) === JSON.stringify(b.quantiles)
  );
}

export function getBaselineSyncStatus(): BaselineSyncStatus {
  return { ...status };
}

/** 공공데이터포털을 확인하고, 검증된 분포만 저장하고 적용합니다. 실패하면 기존 분포를 유지합니다. */
export function syncBaseline(store: BaselineStore): Promise<BaselineSyncStatus> {
  if (syncing) return syncing;
  syncing = (async () => {
    const checkedAt = new Date().toISOString();
    try {
      const current = await loadStoredBaseline(store);
      const latest = await downloadLatest();
      if (latest.incomeYear < current.incomeYear) {
        throw new Error(`받은 자료의 귀속연도(${latest.incomeYear})가 현재 자료(${current.incomeYear})보다 이전이에요.`);
      }

      if (sameDistribution(current, latest) && current.source === 'public-data') {
        await store.save({ ...current, checkedAt });
        status.lastResult = 'unchanged';
      } else {
        if (!applyNationalBaseline(latest)) throw new Error('새 분포를 적용하지 못했어요.');
        await store.save({ ...latest, checkedAt });
        status.lastResult = 'updated';
      }
      status.lastError = null;
    } catch (error) {
      status.lastResult = 'failed';
      status.lastError = error instanceof Error ? error.message : String(error);
      console.warn('[baseline] update skipped, keeping previous baseline:', status.lastError);
    }
    status.lastCheckedAt = checkedAt;
    return getBaselineSyncStatus();
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}

export function baselineResponse() {
  const baseline = getNationalBaseline();
  return {
    ...baseline,
    fallback: baseline.source === 'bundled' ? BUNDLED_BASELINE.incomeYear : null,
    sync: getBaselineSyncStatus(),
    sourceUrl: PUBLIC_DATA_PAGE,
  };
}

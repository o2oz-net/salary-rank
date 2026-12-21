export type QuantilePoint = readonly [number, number];

export type NationalBaseline = {
  /** 근로소득 귀속연도 */
  incomeYear: number;
  quantiles: QuantilePoint[];
  mean: number;
  median: number;
  population: number;
  source: 'bundled' | 'public-data';
  fileName: string;
  checkedAt: string | null;
  updatedAt: string | null;
};

export const BUNDLED_BASELINE: NationalBaseline = {
  incomeYear: 2024,
  quantiles: [
    [0.01, 1_200_000],
    [0.05, 4_200_000],
    [0.1, 7_670_000],
    [0.2, 15_500_000],
    [0.3, 23_840_000],
    [0.4, 28_600_000],
    [0.5, 33_880_000],
    [0.6, 41_200_000],
    [0.7, 50_050_000],
    [0.8, 64_430_000],
    [0.9, 89_430_000],
    [0.95, 115_600_000],
    [0.99, 197_150_000],
    [0.999, 520_000_000],
  ],
  mean: 44_750_000,
  median: 33_880_000,
  population: 21_078_535,
  source: 'bundled',
  fileName: '국세청_근로소득 백분위(천분위) 자료_20251231',
  checkedAt: null,
  updatedAt: null,
};

let activeBaseline: NationalBaseline = BUNDLED_BASELINE;

export function getNationalBaseline(): NationalBaseline {
  return activeBaseline;
}

export function isValidBaseline(value: unknown): value is NationalBaseline {
  if (!value || typeof value !== 'object') return false;
  const baseline = value as NationalBaseline;
  if (!Number.isInteger(baseline.incomeYear) || baseline.incomeYear < 2015 || baseline.incomeYear > 2100) {
    return false;
  }
  if (!Array.isArray(baseline.quantiles) || baseline.quantiles.length < 10) return false;
  if (!Number.isFinite(baseline.mean) || baseline.mean < 10_000_000 || baseline.mean > 200_000_000) return false;
  if (!Number.isFinite(baseline.median) || baseline.median < 5_000_000 || baseline.median > 150_000_000) return false;
  if (!Number.isFinite(baseline.population) || baseline.population < 1_000_000) return false;

  let previousCdf = 0;
  let previousSalary = 0;
  for (const point of baseline.quantiles) {
    if (!Array.isArray(point) || point.length !== 2) return false;
    const [cdf, salary] = point;
    if (!Number.isFinite(cdf) || !Number.isFinite(salary)) return false;
    if (cdf <= previousCdf || cdf >= 1) return false;
    if (salary <= previousSalary || salary <= 0) return false;
    previousCdf = cdf;
    previousSalary = salary;
  }
  return true;
}

/** 검증을 통과한 기준 분포만 적용합니다. 더 오래된 귀속연도는 적용하지 않습니다. */
export function applyNationalBaseline(value: unknown): boolean {
  if (!isValidBaseline(value)) return false;
  if (value.incomeYear < activeBaseline.incomeYear) return false;
  activeBaseline = {
    ...value,
    quantiles: value.quantiles.map(([cdf, salary]) => [cdf, salary] as const),
  };
  return true;
}

export function resetNationalBaseline(): void {
  activeBaseline = BUNDLED_BASELINE;
}

type ParsedBin = {
  topPercent: number;
  count: number;
  totalSalaryEok: number;
};

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      cells.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells.map((cell) => cell.trim());
}

function parseNumber(value: string): number {
  return Number(value.replace(/,/g, '').trim());
}

export function decodePublicDataCsv(bytes: ArrayBuffer): string {
  const utf8 = new TextDecoder('utf-8').decode(bytes);
  if (utf8.includes('구분') && utf8.includes('총급여')) return utf8;
  try {
    return new TextDecoder('euc-kr').decode(bytes);
  } catch {
    return utf8;
  }
}

function interpolate(points: QuantilePoint[], cdf: number): number {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  if (cdf <= sorted[0][0]) return sorted[0][1];
  const last = sorted[sorted.length - 1];
  if (cdf >= last[0]) return last[1];
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const [x0, y0] = sorted[i];
    const [x1, y1] = sorted[i + 1];
    if (cdf >= x0 && cdf <= x1) {
      const t = (cdf - x0) / (x1 - x0);
      return Math.exp(Math.log(y0) + t * (Math.log(y1) - Math.log(y0)));
    }
  }
  return last[1];
}

const TARGET_CDFS = [0.01, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.99, 0.999];

export type BaselineBuildResult =
  | { ok: true; baseline: NationalBaseline }
  | { ok: false; reason: string };

/**
 * 국세청 백분위 CSV를 기준 분포로 변환합니다.
 * 각 구간의 1인 평균 총급여를 그 구간의 중간 순위에 놓고 보간합니다.
 */
export function buildBaselineFromCsv(
  csvText: string,
  meta: { incomeYear: number; fileName: string; checkedAt?: string },
): BaselineBuildResult {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return { ok: false, reason: 'CSV가 비어 있어요.' };

  const header = parseCsvLine(lines[0]).map((cell) => cell.replace(/\s/g, ''));
  const labelIndex = header.indexOf('구분');
  const countIndex = header.indexOf('인원');
  const salaryIndex = header.indexOf('총급여');
  if (labelIndex < 0 || countIndex < 0 || salaryIndex < 0) {
    return { ok: false, reason: '필수 열(구분, 인원, 총급여)을 찾지 못했어요.' };
  }

  const bins: ParsedBin[] = [];
  for (const line of lines.slice(1)) {
    const cells = parseCsvLine(line);
    const label = (cells[labelIndex] ?? '').replace(/\s/g, '');
    const match = label.match(/^상위([\d.]+)%$/);
    if (!match) return { ok: false, reason: `구간 이름을 해석하지 못했어요: ${label}` };
    const topPercent = Number(match[1]);
    const count = parseNumber(cells[countIndex] ?? '');
    const totalSalaryEok = parseNumber(cells[salaryIndex] ?? '');
    if (!Number.isFinite(topPercent) || !Number.isFinite(count) || !Number.isFinite(totalSalaryEok)) {
      return { ok: false, reason: '숫자 형식이 올바르지 않은 행이 있어요.' };
    }
    if (count <= 0 || totalSalaryEok < 0) return { ok: false, reason: '인원이나 총급여가 올바르지 않아요.' };
    bins.push({ topPercent, count, totalSalaryEok });
  }

  if (bins.length < 100 || bins.length > 120) {
    return { ok: false, reason: `구간 수가 예상과 달라요: ${bins.length}` };
  }

  bins.sort((a, b) => a.topPercent - b.topPercent);
  for (let i = 1; i < bins.length; i += 1) {
    if (bins[i].topPercent <= bins[i - 1].topPercent) {
      return { ok: false, reason: '구간 구분이 중복돼요.' };
    }
  }
  if (Math.abs(bins[bins.length - 1].topPercent - 100) > 0.001) {
    return { ok: false, reason: '마지막 구간이 상위 100%가 아니에요.' };
  }

  const population = bins.reduce((sum, bin) => sum + bin.count, 0);
  const totalSalary = bins.reduce((sum, bin) => sum + bin.totalSalaryEok * 100_000_000, 0);
  if (population < 1_000_000) return { ok: false, reason: '전체 인원이 너무 적어요.' };

  const points: QuantilePoint[] = [];
  let cumulative = 0;
  let previousAverage = Number.POSITIVE_INFINITY;
  for (const bin of bins) {
    const average = (bin.totalSalaryEok * 100_000_000) / bin.count;
    if (average > previousAverage * 1.001) {
      return { ok: false, reason: '상위 구간으로 갈수록 평균 총급여가 높아지는 순서가 맞지 않아요.' };
    }
    previousAverage = average;
    const midpointFromTop = (cumulative + bin.count / 2) / population;
    const cdfFromBottom = 1 - midpointFromTop;
    if (average > 0) points.push([cdfFromBottom, average]);
    cumulative += bin.count;
  }
  points.sort((a, b) => a[0] - b[0]);

  const quantiles: QuantilePoint[] = TARGET_CDFS.map((cdf) => [cdf, Math.round(interpolate(points, cdf))]);
  const median = Math.round(interpolate(points, 0.5));
  const baseline: NationalBaseline = {
    incomeYear: meta.incomeYear,
    quantiles,
    mean: Math.round(totalSalary / population),
    median,
    population,
    source: 'public-data',
    fileName: meta.fileName,
    checkedAt: meta.checkedAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (!isValidBaseline(baseline)) return { ok: false, reason: '변환한 분포가 검증을 통과하지 못했어요.' };
  return { ok: true, baseline };
}

export function parseIncomeYear(text: string): number | null {
  const match = text.match(/(20\d{2})년\s*근로소득/);
  if (!match) return null;
  return Number(match[1]);
}

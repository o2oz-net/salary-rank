import {
  categoryFactor,
  experienceBandFor,
  findAgeBand,
  findJob,
} from './ontology.ts';
import { BUNDLED_BASELINE, getNationalBaseline } from './baseline.ts';

/**
 * 앱에 포함된 국세청 「근로소득 백분위(천분위) 자료」 2024년 귀속 기준 분포.
 * 서버가 공공데이터포털의 검증된 새 자료를 전달하면 계산에는 그 분포를 사용합니다.
 * 아래에서부터의 누적 비율(cdf) → 연 총급여(원).
 */
export const NATIONAL_QUANTILES: ReadonlyArray<readonly [number, number]> = BUNDLED_BASELINE.quantiles;

export const NATIONAL_MEAN = BUNDLED_BASELINE.mean;
export const NATIONAL_MEDIAN = BUNDLED_BASELINE.median;

export const SALARY_MIN = 6_000_000;
export const SALARY_MAX = 1_000_000_000;
export const MIN_CELL_SIZE = 5;

export type ComparisonScope = 'job' | 'category' | 'national';
export type SourceKind = 'nts' | 'submitted';

export type ProfileInput = {
  categoryId: string;
  jobId: string;
  years: number;
  ageBand: string;
  salary: number;
};

/** 히스토그램 구간. 집계는 구간 개수만 보관하고 개별 금액은 남기지 않습니다. */
export const BUCKET_EDGES: number[] = (() => {
  const edges: number[] = [0];
  let value = 5_000_000;
  while (value < 300_000_000) {
    edges.push(Math.round(value));
    value *= 1.12;
  }
  edges.push(300_000_000, 500_000_000, 1_000_000_000, Number.POSITIVE_INFINITY);
  return edges;
})();

export function bucketIndex(salary: number): number {
  for (let i = 0; i < BUCKET_EDGES.length - 1; i += 1) {
    if (salary >= BUCKET_EDGES[i] && salary < BUCKET_EDGES[i + 1]) return i;
  }
  return BUCKET_EDGES.length - 2;
}

export function bucketMidpoint(index: number): number {
  const low = BUCKET_EDGES[index] ?? 0;
  const high = BUCKET_EDGES[index + 1] ?? low;
  if (!Number.isFinite(high)) return low * 1.2;
  if (low === 0) return high * 0.6;
  return Math.sqrt(low * high);
}

function interpolateLog(points: ReadonlyArray<readonly [number, number]>, x: number): number {
  if (x <= points[0][0]) {
    const [x0, y0] = points[0];
    const [x1, y1] = points[1];
    const slope = (Math.log(y1) - Math.log(y0)) / (x1 - x0);
    return Math.exp(Math.log(y0) + slope * (x - x0));
  }
  const last = points[points.length - 1];
  if (x >= last[0]) {
    const [x0, y0] = points[points.length - 2];
    const [x1, y1] = last;
    const slope = (Math.log(y1) - Math.log(y0)) / (x1 - x0);
    return Math.exp(Math.log(y1) + slope * (x - x1));
  }
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      return Math.exp(Math.log(y0) + t * (Math.log(y1) - Math.log(y0)));
    }
  }
  return last[1];
}

/** 전국 분포에서 아래로부터 누적 비율 cdf에 해당하는 금액 */
export function nationalSalaryAt(cdf: number): number {
  return interpolateLog(getNationalBaseline().quantiles, Math.min(0.9999, Math.max(0.0001, cdf)));
}

/** 전국 분포에서 금액의 아래로부터 누적 비율 */
export function nationalCdf(salary: number): number {
  const points = getNationalBaseline().quantiles.map(([cdf, amount]) => [Math.log(amount), cdf] as const);
  if (salary <= 0) return 0;
  const value = interpolateLog(points, Math.log(salary));
  return Math.min(0.999, Math.max(0.001, value));
}

export function clampSalary(salary: number): { value: number; clamped: boolean } {
  if (!Number.isFinite(salary)) return { value: SALARY_MIN, clamped: true };
  if (salary < SALARY_MIN) return { value: SALARY_MIN, clamped: true };
  if (salary > SALARY_MAX) return { value: SALARY_MAX, clamped: true };
  return { value: Math.round(salary), clamped: false };
}

/**
 * 비교 집단의 분포 이동 배수.
 * adjusted=true이면 연령대까지 반영해 계급 판정에 사용합니다.
 */
export function distributionScale(
  input: Pick<ProfileInput, 'categoryId' | 'jobId' | 'years' | 'ageBand'>,
  scope: ComparisonScope,
  adjusted: boolean,
): number {
  const experience = experienceBandFor(input.years).factor;
  let base = 1;
  if (scope === 'job') {
    base = findJob(input.categoryId, input.jobId)?.factor ?? categoryFactor(input.categoryId);
  } else if (scope === 'category') {
    base = categoryFactor(input.categoryId);
  }
  const age = adjusted ? (findAgeBand(input.ageBand)?.factor ?? 1) : 1;
  // 연차와 연령은 상관이 있어 중복 반영을 줄입니다.
  const ageEffect = adjusted ? 1 + (age - 1) * 0.55 : 1;
  return base * experience * ageEffect;
}

export function baselineCdf(
  salary: number,
  input: Pick<ProfileInput, 'categoryId' | 'jobId' | 'years' | 'ageBand'>,
  scope: ComparisonScope,
  adjusted: boolean,
): number {
  const scale = distributionScale(input, scope, adjusted);
  return nationalCdf(salary / scale);
}

export function baselineQuantile(
  cdf: number,
  input: Pick<ProfileInput, 'categoryId' | 'jobId' | 'years' | 'ageBand'>,
  scope: ComparisonScope,
  adjusted: boolean,
): number {
  return nationalSalaryAt(cdf) * distributionScale(input, scope, adjusted);
}

export function baselineMean(
  input: Pick<ProfileInput, 'categoryId' | 'jobId' | 'years' | 'ageBand'>,
  scope: ComparisonScope,
  adjusted: boolean,
): number {
  return getNationalBaseline().mean * distributionScale(input, scope, adjusted);
}

export type AggregateStats = {
  count: number;
  weight: number;
  sumWeighted: number;
  buckets: number[];
};

export function emptyAggregate(): AggregateStats {
  return {
    count: 0,
    weight: 0,
    sumWeighted: 0,
    buckets: Array.from({ length: BUCKET_EDGES.length - 1 }, () => 0),
  };
}

/** 제출 히스토그램에서 금액 이하의 누적 비율. 극단 구간은 트리밍합니다. */
export function empiricalCdf(stats: AggregateStats, salary: number): number | null {
  if (stats.weight <= 0) return null;
  const counts = trimBuckets(stats.buckets);
  const total = counts.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return null;

  const index = bucketIndex(salary);
  let below = 0;
  for (let i = 0; i < index; i += 1) below += counts[i];

  const low = BUCKET_EDGES[index];
  const high = Number.isFinite(BUCKET_EDGES[index + 1])
    ? BUCKET_EDGES[index + 1]
    : BUCKET_EDGES[index] * 1.5;
  const within = high > low ? Math.min(1, Math.max(0, (salary - low) / (high - low))) : 0.5;
  return Math.min(0.999, Math.max(0.001, (below + counts[index] * within) / total));
}

/** 분포 양끝 1%를 잘라 극단값이 통계를 흔들지 않게 합니다. */
export function trimBuckets(buckets: number[]): number[] {
  const total = buckets.reduce((sum, value) => sum + value, 0);
  if (total < 20) return [...buckets];
  let trimLow = total * 0.01;
  let trimHigh = total * 0.01;
  const result = [...buckets];
  for (let i = 0; i < result.length && trimLow > 0; i += 1) {
    const cut = Math.min(result[i], trimLow);
    result[i] -= cut;
    trimLow -= cut;
  }
  for (let i = result.length - 1; i >= 0 && trimHigh > 0; i -= 1) {
    const cut = Math.min(result[i], trimHigh);
    result[i] -= cut;
    trimHigh -= cut;
  }
  return result;
}

export function empiricalQuantile(stats: AggregateStats, cdf: number): number | null {
  const counts = trimBuckets(stats.buckets);
  const total = counts.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return null;
  const target = cdf * total;
  let acc = 0;
  for (let i = 0; i < counts.length; i += 1) {
    const next = acc + counts[i];
    if (next >= target && counts[i] > 0) {
      const within = (target - acc) / counts[i];
      const low = BUCKET_EDGES[i] || bucketMidpoint(i) * 0.8;
      const high = Number.isFinite(BUCKET_EDGES[i + 1]) ? BUCKET_EDGES[i + 1] : low * 1.4;
      return low + (high - low) * within;
    }
    acc = next;
  }
  return bucketMidpoint(counts.length - 1);
}

export function empiricalMean(stats: AggregateStats): number | null {
  if (stats.weight <= 0) return null;
  return stats.sumWeighted / stats.weight;
}

const PRIOR_STRENGTH = 20;

/**
 * 기준 분포와 제출 분포를 표본 수에 따라 섞습니다.
 * 제출이 적을수록 국세청 기준 분포의 비중이 큽니다.
 */
export function blendedCdf(baseline: number, empirical: number | null, count: number): number {
  if (empirical == null || count < MIN_CELL_SIZE) return baseline;
  const weight = count / (count + PRIOR_STRENGTH);
  return baseline * (1 - weight) + empirical * weight;
}

export function blendedValue(baseline: number, empirical: number | null, count: number): number {
  if (empirical == null || count < MIN_CELL_SIZE) return baseline;
  const weight = count / (count + PRIOR_STRENGTH);
  return baseline * (1 - weight) + empirical * weight;
}

/** 상위 몇 %인지. 1에 가까울수록 상위입니다. 소수 첫째 자리까지. */
export function toTopPercent(cdfFromBottom: number): number {
  const top = (1 - cdfFromBottom) * 100;
  return Math.round(Math.min(99.9, Math.max(0.1, top)) * 10) / 10;
}

/**
 * 기준 분포에서 멀리 떨어진 값일수록 신뢰도 가중치를 낮춥니다.
 * 이상치가 집계를 크게 흔드는 것을 막습니다.
 */
export function reliabilityWeight(salary: number, expectedMedian: number): number {
  if (expectedMedian <= 0 || salary <= 0) return 0.2;
  const ratio = Math.log(salary / expectedMedian);
  const distance = Math.abs(ratio);
  if (distance <= Math.log(2.5)) return 1;
  if (distance <= Math.log(5)) return 0.6;
  if (distance <= Math.log(10)) return 0.3;
  return 0.1;
}

export function formatWon(value: number): string {
  const manwon = Math.round(value / 10_000);
  if (manwon >= 10_000) {
    const eok = Math.floor(manwon / 10_000);
    const rest = manwon % 10_000;
    return rest === 0 ? `${eok}억 원` : `${eok}억 ${rest.toLocaleString('ko-KR')}만 원`;
  }
  return `${manwon.toLocaleString('ko-KR')}만 원`;
}

export function formatTopPercent(top: number): string {
  return Number.isInteger(top) ? `${top}` : top.toFixed(1);
}

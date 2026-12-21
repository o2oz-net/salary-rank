import { getNationalBaseline } from './baseline.ts';
import {
  EXPERIENCE_BANDS,
  experienceBandFor,
  findAgeBand,
  findCategory,
  findJob,
  isCompanyGroup,
} from './ontology.ts';
import {
  MIN_CELL_SIZE,
  type AggregateStats,
  type ComparisonScope,
  type SourceKind,
  baselineCdf,
  baselineMean,
  baselineQuantile,
  blendedCdf,
  blendedValue,
  bucketIndex,
  clampSalary,
  empiricalCdf,
  empiricalMean,
  empiricalQuantile,
  reliabilityWeight,
  toTopPercent,
  trimBuckets,
  BUCKET_EDGES,
  bucketMidpoint,
} from './distribution.ts';

export type SubmissionInput = {
  categoryId: string;
  jobId: string;
  years: number;
  ageBand: string;
  salary: number;
  companyGroup: string;
  deviceKey: string;
};

export type HistogramBin = {
  from: number;
  to: number;
  share: number;
};

export type RankResult = {
  topPercent: number;
  adjustedTopPercent: number;
  median: number;
  mean: number;
  p25: number;
  p75: number;
  scope: ComparisonScope;
  scopeLabel: string;
  sampleCount: number;
  source: SourceKind;
  sourceLabel: string;
  sourceDetail: string;
  baselineYear: number;
  clamped: boolean;
  histogram: HistogramBin[];
  league: {
    count: number;
    available: boolean;
    bins: HistogramBin[];
    myBin: number;
  };
  adjacent: Array<{ jobId: string; jobName: string; median: number }>;
  raiseRate: number;
  companyGroup?: {
    label: string;
    count: number;
    median: number;
  };
  replacedPrevious: boolean;
};

export type ValidationResult =
  | { ok: true; value: SubmissionInput }
  | { ok: false; message: string };

export { clampSalary };

export function validateSubmission(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== 'object') return { ok: false, message: '입력값을 확인해 주세요.' };
  const body = raw as Record<string, unknown>;
  const categoryId = String(body.categoryId ?? '');
  const jobId = String(body.jobId ?? '');
  const years = Number(body.years);
  const ageBand = String(body.ageBand ?? '');
  const salary = Number(body.salary);
  const companyGroup = String(body.companyGroup ?? 'none');
  const deviceKey = String(body.deviceKey ?? '');

  if (!findCategory(categoryId) || !findJob(categoryId, jobId)) {
    return { ok: false, message: '직군과 직무를 선택해 주세요.' };
  }
  if (!Number.isInteger(years) || years < 0 || years > 50) {
    return { ok: false, message: '연차는 0년부터 50년 사이로 입력해 주세요.' };
  }
  if (!findAgeBand(ageBand)) return { ok: false, message: '연령대를 선택해 주세요.' };
  if (!Number.isFinite(salary) || salary <= 0) {
    return { ok: false, message: '총보상을 입력해 주세요.' };
  }
  if (salary < 1_000_000 || salary > 3_000_000_000) {
    return { ok: false, message: '총보상은 100만 원부터 30억 원 사이로 입력해 주세요.' };
  }
  if (!isCompanyGroup(companyGroup)) return { ok: false, message: '회사군을 다시 선택해 주세요.' };
  if (deviceKey.length < 8 || deviceKey.length > 200) {
    return { ok: false, message: '익명 기기 정보를 확인하지 못했어요.' };
  }

  return {
    ok: true,
    value: { categoryId, jobId, years, ageBand, salary, companyGroup, deviceKey },
  };
}

export function cellKeys(input: Pick<SubmissionInput, 'categoryId' | 'jobId' | 'years' | 'ageBand' | 'companyGroup'>) {
  const exp = experienceBandFor(input.years).id;
  return {
    jobAge: `job:${input.categoryId}:${input.jobId}:${exp}:${input.ageBand}`,
    job: `job:${input.categoryId}:${input.jobId}:${exp}`,
    categoryExp: `cat:${input.categoryId}:${exp}`,
    category: `cat:${input.categoryId}`,
    company: `company:${input.categoryId}:${input.jobId}:${input.companyGroup}`,
    monthCategory: (month: string) => `month:${month}:cat:${input.categoryId}`,
  };
}

export type CellLookup = (key: string) => AggregateStats | undefined;

type Chosen = {
  scope: ComparisonScope;
  stats?: AggregateStats;
  scopeLabel: string;
};

export function chooseScope(
  input: SubmissionInput,
  lookup: CellLookup,
): Chosen {
  const keys = cellKeys(input);
  const job = lookup(keys.job);
  const jobName = findJob(input.categoryId, input.jobId)?.name ?? '직무';
  const categoryName = findCategory(input.categoryId)?.name ?? '직군';
  const band = experienceBandFor(input.years).label;

  if (job && job.count >= MIN_CELL_SIZE) {
    return { scope: 'job', stats: job, scopeLabel: `${jobName} ${band}` };
  }
  const categoryExp = lookup(keys.categoryExp);
  if (categoryExp && categoryExp.count >= MIN_CELL_SIZE) {
    return { scope: 'category', stats: categoryExp, scopeLabel: `${categoryName} 직군 ${band}` };
  }
  const category = lookup(keys.category);
  if (category && category.count >= MIN_CELL_SIZE) {
    return { scope: 'category', stats: category, scopeLabel: `${categoryName} 직군` };
  }

  // 초기에는 직군 대분류 단위의 기준 통계를 제공합니다.
  return { scope: 'category', scopeLabel: `${categoryName} 직군 ${band}` };
}

function displayBins(weights: number[]): HistogramBin[] {
  // 화면용으로 구간을 묶습니다.
  const edges = [
    0,
    20_000_000,
    30_000_000,
    40_000_000,
    50_000_000,
    60_000_000,
    80_000_000,
    100_000_000,
    150_000_000,
    Number.POSITIVE_INFINITY,
  ];
  const bins = edges.slice(0, -1).map((from, i) => ({ from, to: edges[i + 1], share: 0 }));
  const total = weights.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return bins;
  weights.forEach((weight, index) => {
    const mid = bucketMidpoint(index);
    const target = bins.findIndex((bin) => mid >= bin.from && mid < bin.to);
    if (target >= 0) bins[target].share += weight / total;
  });
  return bins;
}

function baselineHistogram(input: SubmissionInput, scope: ComparisonScope): HistogramBin[] {
  const weights = Array.from({ length: BUCKET_EDGES.length - 1 }, (_, index) => {
    const low = index === 0 ? 0.001 : baselineCdf(BUCKET_EDGES[index], input, scope, false);
    const highEdge = BUCKET_EDGES[index + 1];
    const high = Number.isFinite(highEdge) ? baselineCdf(highEdge, input, scope, false) : 1;
    return Math.max(0, high - low);
  });
  return displayBins(weights);
}

function aggregateHistogram(stats: AggregateStats): HistogramBin[] {
  return displayBins(trimBuckets(stats.buckets));
}

function binForSalary(bins: HistogramBin[], salary: number): number {
  const index = bins.findIndex((bin) => salary >= bin.from && salary < bin.to);
  return index >= 0 ? index : bins.length - 1;
}

export function computeRank(
  input: SubmissionInput,
  lookup: CellLookup,
  options: { replacedPrevious?: boolean; month?: string } = {},
): RankResult {
  const clampedSalary = clampSalary(input.salary);
  const salary = clampedSalary.value;
  const chosen = chooseScope(input, lookup);
  const keys = cellKeys(input);
  const count = chosen.stats?.count ?? 0;
  const usesSubmitted = Boolean(chosen.stats && count >= MIN_CELL_SIZE);

  const baseCdf = baselineCdf(salary, input, chosen.scope, false);
  const empirical = usesSubmitted && chosen.stats ? empiricalCdf(chosen.stats, salary) : null;
  const peerCdf = blendedCdf(baseCdf, empirical, count);

  const ageStats = lookup(keys.jobAge);
  const ageUsesSubmitted = Boolean(ageStats && ageStats.count >= MIN_CELL_SIZE);
  const adjustedBase = baselineCdf(salary, input, chosen.scope === 'job' ? 'job' : chosen.scope, true);
  const adjustedEmpirical = ageUsesSubmitted && ageStats ? empiricalCdf(ageStats, salary) : empirical;
  const adjustedCount = ageUsesSubmitted && ageStats ? ageStats.count : count;
  const adjustedCdf = blendedCdf(adjustedBase, adjustedEmpirical, adjustedCount);

  const median = blendedValue(
    baselineQuantile(0.5, input, chosen.scope, false),
    usesSubmitted && chosen.stats ? empiricalQuantile(chosen.stats, 0.5) : null,
    count,
  );
  const mean = blendedValue(
    baselineMean(input, chosen.scope, false),
    usesSubmitted && chosen.stats ? empiricalMean(chosen.stats) : null,
    count,
  );
  const p25 = blendedValue(
    baselineQuantile(0.25, input, chosen.scope, false),
    usesSubmitted && chosen.stats ? empiricalQuantile(chosen.stats, 0.25) : null,
    count,
  );
  const p75 = blendedValue(
    baselineQuantile(0.75, input, chosen.scope, false),
    usesSubmitted && chosen.stats ? empiricalQuantile(chosen.stats, 0.75) : null,
    count,
  );

  const histogram =
    usesSubmitted && chosen.stats ? aggregateHistogram(chosen.stats) : baselineHistogram(input, chosen.scope);

  const leagueStats = lookup(keys.job);
  const leagueCount = leagueStats?.count ?? 0;
  const leagueBins =
    leagueStats && leagueCount >= MIN_CELL_SIZE ? aggregateHistogram(leagueStats) : baselineHistogram(input, 'job');

  const category = findCategory(input.categoryId);
  const adjacent = (category?.jobs ?? [])
    .filter((job) => job.id !== input.jobId)
    .map((job) => {
      const alt = { ...input, jobId: job.id };
      const altStats = lookup(cellKeys(alt).job);
      const altCount = altStats?.count ?? 0;
      return {
        jobId: job.id,
        jobName: job.name,
        median: Math.round(
          blendedValue(
            baselineQuantile(0.5, alt, 'job', false),
            altStats && altCount >= MIN_CELL_SIZE ? empiricalQuantile(altStats, 0.5) : null,
            altCount,
          ),
        ),
      };
    });

  const currentBandIndex = EXPERIENCE_BANDS.findIndex((band) => band.id === experienceBandFor(input.years).id);
  const nextBand = EXPERIENCE_BANDS[Math.min(EXPERIENCE_BANDS.length - 1, currentBandIndex + 1)];
  const currentFactor = experienceBandFor(input.years).factor;
  const yearsGap = Math.max(1, nextBand.min - experienceBandFor(input.years).min || 3);
  const raiseRate =
    nextBand.id === experienceBandFor(input.years).id
      ? 0.025
      : Math.max(0, Math.pow(nextBand.factor / currentFactor, 1 / yearsGap) - 1);

  let companyGroup: RankResult['companyGroup'];
  if (input.companyGroup !== 'none') {
    const companyStats = lookup(keys.company);
    if (companyStats && companyStats.count >= MIN_CELL_SIZE) {
      const medianValue = empiricalQuantile(companyStats, 0.5);
      if (medianValue != null) {
        companyGroup = {
          label: input.companyGroup,
          count: companyStats.count,
          median: Math.round(medianValue),
        };
      }
    }
  }

  return {
    topPercent: toTopPercent(peerCdf),
    adjustedTopPercent: toTopPercent(adjustedCdf),
    median: Math.round(median),
    mean: Math.round(mean),
    p25: Math.round(Math.min(p25, median)),
    p75: Math.round(Math.max(p75, median)),
    scope: chosen.scope,
    scopeLabel: chosen.scopeLabel,
    sampleCount: count,
    source: usesSubmitted ? 'submitted' : 'nts',
    sourceLabel: usesSubmitted ? '실제 제출 데이터 기반' : '국세청 통계 기반',
    baselineYear: getNationalBaseline().incomeYear,
    sourceDetail: usesSubmitted
      ? `같은 조건의 익명 제출 ${count.toLocaleString('ko-KR')}건과 국세청 근로소득 분포(${getNationalBaseline().incomeYear}년 귀속)를 함께 반영했어요.`
      : `국세청 근로소득 백분위 자료(${getNationalBaseline().incomeYear}년 귀속)를 직군·연차 기준으로 보정한 추정치예요. 같은 조건의 제출이 5건 이상 모이면 실제 제출 데이터로 바뀌어요.`,
    clamped: clampedSalary.clamped,
    histogram,
    league: {
      count: leagueCount,
      available: leagueCount >= MIN_CELL_SIZE,
      bins: leagueBins,
      myBin: binForSalary(leagueBins, salary),
    },
    adjacent,
    raiseRate: Math.round(raiseRate * 1000) / 1000,
    companyGroup,
    replacedPrevious: Boolean(options.replacedPrevious),
  };
}

export function contributionWeight(input: SubmissionInput): number {
  const salary = clampSalary(input.salary).value;
  const median = baselineQuantile(0.5, input, 'job', false);
  return reliabilityWeight(salary, median);
}

export function contributionBucket(salary: number): number {
  return bucketIndex(clampSalary(salary).value);
}

export type MonthlyPoint = {
  month: string;
  categories: Array<{
    categoryId: string;
    count: number;
    median: number | null;
  }>;
};

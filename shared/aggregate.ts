import {
  type AggregateStats,
  bucketMidpoint,
  clampSalary,
  empiricalQuantile,
  emptyAggregate,
} from './distribution.ts';
import { CATEGORIES } from './ontology.ts';
import {
  cellKeys,
  computeRank,
  contributionBucket,
  contributionWeight,
  type RankResult,
  type SubmissionInput,
  validateSubmission,
} from './ranking.ts';

export type Contribution = {
  keys: string[];
  bucket: number;
  weight: number;
  salary: number;
};

export type AggregateState = {
  cells: Record<string, AggregateStats>;
  devices: Record<string, Contribution>;
  totalSubmissions: number;
  updatedAt: string;
};

export function emptyState(): AggregateState {
  return { cells: {}, devices: {}, totalSubmissions: 0, updatedAt: new Date().toISOString() };
}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function applyContribution(state: AggregateState, contribution: Contribution, direction: 1 | -1) {
  for (const key of contribution.keys) {
    const cell = state.cells[key] ?? emptyAggregate();
    if (cell.buckets.length !== emptyAggregate().buckets.length) {
      cell.buckets = emptyAggregate().buckets;
    }
    cell.count = Math.max(0, cell.count + direction);
    cell.weight = Math.max(0, cell.weight + direction * contribution.weight);
    cell.sumWeighted = Math.max(0, cell.sumWeighted + direction * contribution.weight * contribution.salary);
    cell.buckets[contribution.bucket] = Math.max(
      0,
      (cell.buckets[contribution.bucket] ?? 0) + direction * contribution.weight,
    );
    if (cell.count === 0) delete state.cells[key];
    else state.cells[key] = cell;
  }
}

export function contributionKeys(input: SubmissionInput, date = new Date()): string[] {
  const keys = cellKeys(input);
  const list = [keys.jobAge, keys.job, keys.categoryExp, keys.category, keys.monthCategory(monthKey(date))];
  if (input.companyGroup !== 'none') list.push(keys.company);
  return list;
}

/**
 * 같은 익명 기기의 재제출은 이전 기여분을 빼고 새 값으로 바꿉니다.
 * 개별 제출 원본 목록은 만들지 않고, 기기별 마지막 집계 기여만 교체용으로 둡니다.
 */
export function submitToState(
  state: AggregateState,
  raw: unknown,
  deviceHash: string,
  date = new Date(),
): { ok: true; result: RankResult; state: AggregateState } | { ok: false; message: string } {
  const validated = validateSubmission(raw);
  if (!validated.ok) return validated;
  const input = { ...validated.value, deviceKey: deviceHash };
  const previous = state.devices[deviceHash];
  if (previous) applyContribution(state, previous, -1);

  const salary = clampSalary(input.salary).value;
  const bucket = contributionBucket(salary);
  const contribution: Contribution = {
    keys: contributionKeys(input, date),
    bucket,
    weight: contributionWeight(input),
    // 정확한 금액 대신 구간 대표값만 교체용으로 보관합니다.
    salary: bucketMidpoint(bucket),
  };
  applyContribution(state, contribution, 1);
  state.devices[deviceHash] = contribution;
  if (!previous) state.totalSubmissions += 1;
  state.updatedAt = date.toISOString();

  const result = computeRank(input, (key) => state.cells[key], {
    replacedPrevious: Boolean(previous),
  });
  return { ok: true, result, state };
}

export function rankFromState(state: AggregateState, raw: unknown): { ok: true; result: RankResult } | { ok: false; message: string } {
  const validated = validateSubmission({ ...(raw as object), deviceKey: 'preview-device' });
  if (!validated.ok) return validated;
  return { ok: true, result: computeRank(validated.value, (key) => state.cells[key]) };
}

export function monthlyReport(state: AggregateState, date = new Date()) {
  const months: string[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - i, 1));
    months.push(monthKey(d));
  }
  return {
    totalSubmissions: state.totalSubmissions,
    updatedAt: state.updatedAt,
    months: months.map((month) => ({
      month,
      categories: CATEGORIES.map((category) => {
        const cell = state.cells[`month:${month}:cat:${category.id}`];
        const count = cell?.count ?? 0;
        return {
          categoryId: category.id,
          name: category.name,
          emoji: category.emoji,
          count,
          median: cell && count >= 5 ? Math.round(empiricalQuantile(cell, 0.5) ?? 0) : null,
        };
      }),
    })),
  };
}
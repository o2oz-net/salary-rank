import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyState, submitToState } from '../shared/aggregate.ts';
import { badgeForTopPercent, BADGE_ORDER, RANK_BADGES } from '../src/data/rank_badges.ts';
import { REVEAL_DURATION_MS } from '../src/config/reveal.ts';
import {
  clampSalary,
  computeRank,
  contributionWeight,
  validateSubmission,
} from '../shared/ranking.ts';
import { SALARY_MAX, SALARY_MIN } from '../shared/distribution.ts';
import { CATEGORIES } from '../shared/ontology.ts';
import { calculateNetPay } from '../src/domain/netPay.ts';

const base = {
  categoryId: 'it',
  jobId: 'backend',
  years: 5,
  ageBand: '30s',
  companyGroup: 'none',
  deviceKey: 'device-test-0001',
};

test('직군 10개와 직무 40개를 제공한다', () => {
  assert.equal(CATEGORIES.length, 10);
  assert.equal(CATEGORIES.reduce((sum, category) => sum + category.jobs.length, 0), 40);
});

test('연봉이 오르면 상위 백분위가 낮아지거나 같고 계급은 내려가지 않는다', () => {
  let previousTop = 101;
  let previousAdjusted = 101;
  let previousBadge = -1;
  for (let salary = 10_000_000; salary <= 400_000_000; salary += 1_000_000) {
    const result = computeRank({ ...base, salary }, () => undefined);
    assert.ok(result.topPercent <= previousTop + 1e-9, `peer percentile rose at ${salary}`);
    assert.ok(result.adjustedTopPercent <= previousAdjusted + 1e-9, `adjusted percentile rose at ${salary}`);
    const badgeIndex = BADGE_ORDER.indexOf(badgeForTopPercent(result.adjustedTopPercent, 'default').id);
    assert.ok(badgeIndex >= previousBadge, `badge dropped at ${salary}`);
    previousTop = result.topPercent;
    previousAdjusted = result.adjustedTopPercent;
    previousBadge = badgeIndex;
  }
});

test('계급 경계가 기획안과 같다', () => {
  assert.equal(badgeForTopPercent(1, 'default').name, '회삿요정');
  assert.equal(badgeForTopPercent(5, 'default').name, '대박임');
  assert.equal(badgeForTopPercent(25, 'default').name, '승진 요정');
  assert.equal(badgeForTopPercent(50, 'default').name, '국민 평균러');
  assert.equal(badgeForTopPercent(75, 'default').name, '국민 평균러');
  assert.equal(badgeForTopPercent(76, 'default').name, '훈훈한 성장세');
  assert.ok(RANK_BADGES.every((badge) => 'season' in badge));
  assert.equal(badgeForTopPercent(3, 'year-end').name, '환급 미친자');
});

test('이상치는 허용 범위로 맞추고 신뢰도 가중치를 낮춘다', () => {
  assert.deepEqual(clampSalary(100), { value: SALARY_MIN, clamped: true });
  assert.deepEqual(clampSalary(9_000_000_000), { value: SALARY_MAX, clamped: true });
  const normal = contributionWeight({ ...base, salary: 60_000_000 });
  const extreme = contributionWeight({ ...base, salary: 900_000_000 });
  assert.equal(normal, 1);
  assert.ok(extreme < normal);
});

test('같은 기기의 재제출은 건수를 늘리지 않고 이전 값을 교체한다', () => {
  const state = emptyState();
  const first = submitToState(state, { ...base, salary: 50_000_000 }, 'hash-a');
  assert.ok(first.ok);
  const second = submitToState(state, { ...base, salary: 70_000_000 }, 'hash-a');
  assert.ok(second.ok);
  assert.equal(state.totalSubmissions, 1);
  assert.equal(state.cells['job:it:backend:y3'].count, 1);
  assert.equal(second.result.replacedPrevious, true);

  submitToState(state, { ...base, salary: 55_000_000 }, 'hash-b');
  assert.equal(state.totalSubmissions, 2);
  assert.equal(state.cells['job:it:backend:y3'].count, 2);
});

test('제출이 5건 미만이면 실제 제출 통계를 노출하지 않고 리그는 모집 중이다', () => {
  const state = emptyState();
  for (let i = 0; i < 4; i += 1) {
    submitToState(state, { ...base, salary: 50_000_000 + i * 1_000_000 }, `hash-${i}`);
  }
  const before = submitToState(state, { ...base, salary: 60_000_000 }, 'hash-check');
  assert.ok(before.ok);
  assert.equal(before.result.source, 'submitted');
  assert.equal(before.result.league.available, true);

  const small = emptyState();
  const one = submitToState(small, { ...base, salary: 60_000_000 }, 'only');
  assert.ok(one.ok);
  assert.equal(one.result.source, 'nts');
  assert.equal(one.result.sourceLabel, '국세청 통계 기반');
  assert.equal(one.result.league.available, false);
});

test('잘못된 입력은 거절한다', () => {
  assert.equal(validateSubmission({ ...base, salary: 10 }).ok, false);
  assert.equal(validateSubmission({ ...base, jobId: 'unknown', salary: 50_000_000 }).ok, false);
  assert.equal(validateSubmission({ ...base, salary: 50_000_000 }).ok, true);
});

test('등수 공개 연출은 1.5초를 넘지 않는다', () => {
  assert.ok(REVEAL_DURATION_MS <= 1500);
});

test('실수령액은 세전 월급보다 작다', () => {
  const result = calculateNetPay({
    annualGross: 50_000_000,
    dependents: 1,
    childrenUnder20: 0,
    monthlyNonTaxable: 200_000,
  });
  assert.ok(result.monthlyNet > 0);
  assert.ok(result.monthlyNet < result.monthlyGross);
});

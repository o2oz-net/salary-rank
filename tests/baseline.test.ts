import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  BUNDLED_BASELINE,
  applyNationalBaseline,
  buildBaselineFromCsv,
  decodePublicDataCsv,
  getNationalBaseline,
  isValidBaseline,
  parseIncomeYear,
  resetNationalBaseline,
} from '../shared/baseline.ts';
import { nationalSalaryAt } from '../shared/distribution.ts';

async function sampleCsv(): Promise<string> {
  const bytes = await readFile(new URL('./fixtures/nts-percentile-2024.csv', import.meta.url));
  return decodePublicDataCsv(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
}

test('공공데이터포털 CSV를 기준 분포로 변환한다', async () => {
  const built = buildBaselineFromCsv(await sampleCsv(), {
    incomeYear: 2024,
    fileName: '국세청_근로소득 백분위(천분위) 자료_20251231',
  });
  assert.ok(built.ok, built.ok ? '' : built.reason);
  assert.equal(built.baseline.population, 21_078_535);
  assert.ok(Math.abs(built.baseline.mean - 44_749_680) < 10);
  assert.ok(isValidBaseline(built.baseline));
  assert.equal(built.baseline.incomeYear, 2024);
  const median = built.baseline.quantiles.find(([cdf]) => cdf === 0.5)?.[1] ?? 0;
  assert.ok(median > 30_000_000 && median < 38_000_000, `median ${median}`);
});

test('형식이 깨진 자료는 반영하지 않는다', () => {
  const broken = buildBaselineFromCsv('구분,인원\n상위 1%,10', { incomeYear: 2025, fileName: 'x' });
  assert.equal(broken.ok, false);
  const html = buildBaselineFromCsv('<html>error</html>', { incomeYear: 2025, fileName: 'x' });
  assert.equal(html.ok, false);
});

test('이전 귀속연도와 잘못된 분포는 적용하지 않는다', () => {
  resetNationalBaseline();
  assert.equal(applyNationalBaseline({ ...BUNDLED_BASELINE, incomeYear: 2023 }), false);
  assert.equal(
    applyNationalBaseline({
      ...BUNDLED_BASELINE,
      incomeYear: 2025,
      quantiles: BUNDLED_BASELINE.quantiles.map(([cdf]) => [cdf, 1]),
    }),
    false,
  );
  assert.equal(getNationalBaseline().incomeYear, 2024);
});

test('검증된 새 연도 분포를 계산에 적용한다', () => {
  resetNationalBaseline();
  const before = nationalSalaryAt(0.5);
  const next = {
    ...BUNDLED_BASELINE,
    incomeYear: 2025,
    source: 'public-data' as const,
    quantiles: BUNDLED_BASELINE.quantiles.map(([cdf, salary]) => [cdf, Math.round(salary * 1.1)] as const),
    mean: Math.round(BUNDLED_BASELINE.mean * 1.1),
    median: Math.round(BUNDLED_BASELINE.median * 1.1),
  };
  assert.equal(applyNationalBaseline(next), true);
  assert.equal(getNationalBaseline().incomeYear, 2025);
  assert.ok(nationalSalaryAt(0.5) > before);
  resetNationalBaseline();
});

test('자료 설명에서 귀속연도를 읽는다', () => {
  assert.equal(parseIncomeYear('2024년 근로소득에 대한 2025년 신고 자료입니다.'), 2024);
  assert.equal(parseIncomeYear('설명 없음'), null);
});

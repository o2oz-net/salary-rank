import { useEffect, useState } from 'react';
import { BannerAdSlot } from '../components/BannerAdSlot';
import { PageShell } from '../components/PageShell';
import { fetchMonthlyReport, type MonthlyReport } from '../services/api';
import { baselineQuantile, formatWon } from '../../shared/distribution';
import { getNationalBaseline } from '../../shared/baseline';
import { subscribeBaseline } from '../services/baseline';
import { CATEGORIES } from '../../shared/ontology';

export function MonthlyPage() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [baselineYear, setBaselineYear] = useState(getNationalBaseline().incomeYear);

  useEffect(() => subscribeBaseline(() => setBaselineYear(getNationalBaseline().incomeYear)), []);

  useEffect(() => {
    void fetchMonthlyReport().then((value) => {
      setReport(value);
      setLoaded(true);
    });
  }, []);

  const current = report?.months[report.months.length - 1];
  const previous = report?.months[report.months.length - 2];

  return (
    <PageShell title="월간 리포트" backTo="/">
      <section className="league-head">
        <p className="hero__eyebrow">직군별 연봉 요약</p>
        <h2>{current ? `${current.month.replace('-', '년 ')}월` : '이번 달'} 리포트</h2>
        <p className="muted">
          {report
            ? `지금까지 익명 제출 ${report.totalSubmissions.toLocaleString('ko-KR')}건이 모였어요.`
            : '제출 집계를 불러오지 못해 기준 통계의 직군별 중앙값을 보여드려요.'}
        </p>
      </section>

      <div className="monthly-list">
        {CATEGORIES.map((category) => {
          const row = current?.categories.find((item) => item.categoryId === category.id);
          const prev = previous?.categories.find((item) => item.categoryId === category.id);
          const baseline = baselineQuantile(
            0.5,
            { categoryId: category.id, jobId: category.jobs[0].id, years: 5, ageBand: '30s' },
            'category',
            false,
          );
          const submitted = row?.median != null && row.count >= 5;
          const median = submitted && row?.median != null ? row.median : baseline;
          const change =
            submitted && prev?.median != null && prev.count >= 5 && row?.median != null
              ? ((row.median - prev.median) / prev.median) * 100
              : null;
          return (
            <article className="monthly-card" key={category.id}>
              <span className="monthly-card__emoji">{category.emoji}</span>
              <div className="monthly-card__body">
                <strong>{category.name}</strong>
                <small>
                  {submitted
                    ? `실제 제출 ${row?.count.toLocaleString('ko-KR')}건`
                    : `국세청 통계 기반 추정${row && row.count > 0 ? ` · 제출 ${row.count}건` : ''}`}
                </small>
              </div>
              <div className="monthly-card__value">
                <strong>{formatWon(median)}</strong>
                {change != null ? (
                  <small className={change >= 0 ? 'up' : 'down'}>
                    전월 대비 {change >= 0 ? '+' : ''}
                    {change.toFixed(1)}%
                  </small>
                ) : (
                  <small>중앙값</small>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!loaded ? <p className="muted">리포트를 불러오는 중이에요.</p> : null}
      <p className="source-detail">
        {`직군별 제출이 5건 미만이면 국세청 근로소득 분포(${baselineYear}년 귀속)를 직군 기준으로 보정한 중앙값을 표시해요. 5년차 기준이에요.`}
      </p>
      <BannerAdSlot />
    </PageShell>
  );
}

import { BannerAdSlot } from '../components/BannerAdSlot';
import { BoxPlot, Histogram } from '../components/Histogram';
import { PageShell } from '../components/PageShell';
import { SourceBadge } from '../components/SourceBadge';
import { useSavedResult } from '../hooks/useSavedResult';
import { baselineQuantile, formatWon } from '../../shared/distribution';
import { findJob } from '../../shared/ontology';

function myBin(bins: { from: number; to: number }[], salary: number) {
  const index = bins.findIndex((bin) => salary >= bin.from && salary < bin.to);
  return index >= 0 ? index : bins.length - 1;
}

export function DistributionPage() {
  const { saved, loaded } = useSavedResult();
  if (!loaded || !saved) {
    return (
      <PageShell title="분포 리포트">
        <p className="lead">불러오는 중이에요.</p>
      </PageShell>
    );
  }

  const { input, result } = saved;
  const jobName = findJob(input.categoryId, input.jobId)?.name ?? '직무';
  const low = baselineQuantile(0.1, input, result.scope, false);
  const high = baselineQuantile(0.9, input, result.scope, false);

  return (
    <PageShell title="분포 리포트" backTo="/result?replay=0">
      <section className="card">
        <div className="card__head">
          <h2>{result.scopeLabel} 분포</h2>
          <SourceBadge source={result.source} label={result.sourceLabel} />
        </div>
        <Histogram bins={result.histogram} highlight={myBin(result.histogram, input.salary)} />
      </section>

      <section className="card">
        <h2>상자그림</h2>
        <BoxPlot
          p25={result.p25}
          median={result.median}
          p75={result.p75}
          salary={input.salary}
          low={Math.min(low, result.p25)}
          high={Math.max(high, result.p75)}
        />
      </section>

      <section className="card">
        <h2>같은 직군의 인접 직무 중앙값</h2>
        <ul className="compare-list">
          <li className="compare-list__me">
            <span>{jobName} · 내 직무</span>
            <strong>{formatWon(result.median)}</strong>
          </li>
          {result.adjacent.map((item) => (
            <li key={item.jobId}>
              <span>{item.jobName}</span>
              <strong>{formatWon(item.median)}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>연차당 평균 인상률</h2>
        <p className="big-number">연 {(result.raiseRate * 100).toFixed(1)}%</p>
        <p className="muted">
          다음 연차 구간의 기준 중앙값 차이를 연 단위로 나눈 추정치예요. 실제 인상률은 회사와 직무에 따라 달라요.
        </p>
      </section>

      <p className="source-detail">{result.sourceDetail}</p>
      <BannerAdSlot />
    </PageShell>
  );
}

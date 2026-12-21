import { BannerAdSlot } from '../components/BannerAdSlot';
import { Histogram } from '../components/Histogram';
import { PageShell } from '../components/PageShell';
import { useSavedResult } from '../hooks/useSavedResult';
import { formatTopPercent } from '../../shared/distribution';
import { experienceBandFor, findJob } from '../../shared/ontology';

export function LeaguePage() {
  const { saved, loaded } = useSavedResult();
  if (!loaded || !saved) {
    return (
      <PageShell title="익명 리그">
        <p className="lead">불러오는 중이에요.</p>
      </PageShell>
    );
  }

  const { input, result } = saved;
  const jobName = findJob(input.categoryId, input.jobId)?.name ?? '직무';
  const band = experienceBandFor(input.years).label;
  const league = result.league;

  const standings = [...league.bins]
    .map((bin, index) => ({ bin, index }))
    .filter((row) => row.bin.share > 0)
    .sort((a, b) => b.bin.from - a.bin.from);

  return (
    <PageShell title="익명 리그" backTo="/result?replay=0">
      <section className="league-head">
        <p className="hero__eyebrow">같은 조건끼리</p>
        <h2>
          {jobName} {band} 리그
        </h2>
        <p className="muted">참여자의 이름이나 금액은 공개하지 않고, 구간별 분포만 보여줘요.</p>
      </section>

      {!league.available ? (
        <section className="card empty-card">
          <span className="empty-card__emoji">🙋</span>
          <h2>참여자 모집 중</h2>
          <p>
            이 리그의 익명 제출은 현재 {league.count.toLocaleString('ko-KR')}건이에요. 5건 이상 모이면 실제 제출 기준 순위표를 열어요.
            그때까지는 작은 집단이 드러나지 않도록 순위표를 숨겨요.
          </p>
        </section>
      ) : (
        <>
          <section className="card">
            <div className="card__head">
              <h2>리그 순위표</h2>
              <span className="muted">참여 {league.count.toLocaleString('ko-KR')}건</span>
            </div>
            <ol className="league-table">
              {standings.map((row, order) => {
                const mine = row.index === league.myBin;
                const from = Math.round(row.bin.from / 10_000).toLocaleString('ko-KR');
                const range = Number.isFinite(row.bin.to)
                  ? `${from}만 ~ ${Math.round(row.bin.to / 10_000).toLocaleString('ko-KR')}만 원`
                  : `${from}만 원 이상`;
                return (
                  <li key={row.index} className={mine ? 'league-table__mine' : ''}>
                    <span className="league-table__rank">{order + 1}</span>
                    <span className="league-table__range">
                      {range}
                      {mine ? <em>내 위치</em> : null}
                    </span>
                    <span className="league-table__share">{Math.round(row.bin.share * 100)}%</span>
                  </li>
                );
              })}
            </ol>
          </section>
          <section className="card">
            <h2>리그 분포</h2>
            <Histogram bins={league.bins} highlight={league.myBin} />
            <p className="muted">
              이 리그에서 내 위치는 상위 {formatTopPercent(result.topPercent)}% 부근이에요.
            </p>
          </section>
        </>
      )}

      <BannerAdSlot />
    </PageShell>
  );
}

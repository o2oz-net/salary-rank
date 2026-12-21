import { BannerAdSlot } from '../components/BannerAdSlot';
import { PageShell } from '../components/PageShell';
import { SourceBadge } from '../components/SourceBadge';
import { useSavedResult } from '../hooks/useSavedResult';
import { formatWon } from '../../shared/distribution';

export function JobChangePage() {
  const { saved, loaded } = useSavedResult();
  if (!loaded || !saved) {
    return (
      <PageShell title="이직 예상 레인지">
        <p className="lead">불러오는 중이에요.</p>
      </PageShell>
    );
  }
  const { input, result } = saved;
  const rows = [
    { label: '하위 25%', value: result.p25 },
    { label: '중앙', value: result.median },
    { label: '상위 25%', value: result.p75 },
  ];
  const max = Math.max(result.p75, input.salary);

  return (
    <PageShell title="이직 예상 레인지" backTo="/result?replay=0">
      <section className="card">
        <div className="card__head">
          <h2>{result.scopeLabel}</h2>
          <SourceBadge source={result.source} label={result.sourceLabel} />
        </div>
        <p className="lead">당신 조건과 같은 집단의 연봉 분포로 본 이직 협상 참고 범위예요.</p>
        <div className="range-list">
          {rows.map((row) => (
            <div className="range-row" key={row.label}>
              <div className="range-row__top">
                <span>{row.label}</span>
                <strong>{formatWon(row.value)}</strong>
              </div>
              <div className="range-row__track">
                <div className="range-row__bar" style={{ width: `${(row.value / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="muted">
          {`현재 내 총보상은 ${formatWon(input.salary)}이에요.`}
          {input.salary < result.median
            ? ` 중앙값까지는 ${formatWon(result.median - input.salary)} 차이가 있어요.`
            : ' 중앙값 이상이에요.'}
        </p>
      </section>
      <p className="source-detail">
        이직 제안 금액을 보장하는 값이 아니에요. 협상 전에 같은 조건의 분포를 확인하는 참고 자료로 사용해 주세요.
      </p>
      <BannerAdSlot />
    </PageShell>
  );
}

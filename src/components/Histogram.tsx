import type { HistogramBin } from '../../shared/ranking';
import { formatWon } from '../../shared/distribution';

function label(bin: HistogramBin): string {
  const man = (value: number) => {
    const amount = Math.round(value / 10_000);
    if (amount >= 10_000) return `${amount / 10_000}억`;
    return `${amount.toLocaleString('ko-KR')}만`;
  };
  if (bin.from === 0) return `${man(bin.to)} 미만`;
  if (!Number.isFinite(bin.to)) return `${man(bin.from)} 이상`;
  return `${man(bin.from)}~${man(bin.to)}`;
}

export function Histogram({
  bins,
  highlight,
  markerLabel = '내 위치',
}: {
  bins: HistogramBin[];
  highlight?: number;
  markerLabel?: string;
}) {
  const max = Math.max(...bins.map((bin) => bin.share), 0.01);
  return (
    <div className="histogram" role="img" aria-label="연봉 분포 히스토그램">
      {bins.map((bin, index) => {
        const active = index === highlight;
        return (
          <div className={`histogram__row ${active ? 'histogram__row--active' : ''}`} key={`${bin.from}-${bin.to}`}>
            <span className="histogram__label">{label(bin)}</span>
            <div className="histogram__track">
              <div className="histogram__bar" style={{ width: `${Math.max(2, (bin.share / max) * 100)}%` }} />
              {active ? <span className="histogram__marker">{markerLabel}</span> : null}
            </div>
            <span className="histogram__share">{Math.round(bin.share * 100)}%</span>
          </div>
        );
      })}
    </div>
  );
}

export function BoxPlot({
  p25,
  median,
  p75,
  salary,
  low,
  high,
}: {
  p25: number;
  median: number;
  p75: number;
  salary: number;
  low: number;
  high: number;
}) {
  const min = Math.min(low, salary) * 0.9;
  const max = Math.max(high, salary) * 1.05;
  const pos = (value: number) => `${Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))}%`;

  return (
    <div className="boxplot">
      <div className="boxplot__track">
        <div className="boxplot__whisker" style={{ left: pos(low), width: `calc(${pos(high)} - ${pos(low)})` }} />
        <div className="boxplot__box" style={{ left: pos(p25), width: `calc(${pos(p75)} - ${pos(p25)})` }} />
        <div className="boxplot__median" style={{ left: pos(median) }} title={`중앙값 ${formatWon(median)}`} />
        <div className="boxplot__me" style={{ left: pos(salary) }}>
          <span>나</span>
        </div>
      </div>
      <div className="boxplot__legend">
        <span>하위 25% {formatWon(p25)}</span>
        <span>중앙 {formatWon(median)}</span>
        <span>상위 25% {formatWon(p75)}</span>
      </div>
    </div>
  );
}

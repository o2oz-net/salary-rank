import { useEffect, useState } from 'react';
import { Button } from '@toss/tds-mobile';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BannerAdSlot } from '../components/BannerAdSlot';
import { PageShell } from '../components/PageShell';
import { RankReveal } from '../components/RankReveal';
import { SourceBadge } from '../components/SourceBadge';
import { INTERSTITIAL_NOTICE } from '../config/monetization';
import { badgeForTopPercent } from '../data/rank_badges';
import {
  canOfferInterstitial,
  markResultShown,
  preloadInterstitial,
  showTransitionInterstitial,
} from '../services/ads';
import { restoreResult, type SavedResult } from '../services/session';
import { calculateNetPay } from '../domain/netPay';
import { formatTopPercent, formatWon } from '../../shared/distribution';
import { COMPANY_GROUPS, findAgeBand, findJob } from '../../shared/ontology';

export function ResultPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [saved, setSaved] = useState<SavedResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [revealed, setRevealed] = useState(params.get('replay') === '0');
  const [offerAd, setOfferAd] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    void restoreResult().then((value) => {
      setSaved(value);
      setLoaded(true);
      if (!value) navigate('/submit', { replace: true });
    });
    preloadInterstitial();
  }, [navigate]);

  useEffect(() => {
    if (!revealed) return;
    markResultShown();
    const timer = window.setInterval(() => setOfferAd(canOfferInterstitial()), 500);
    return () => window.clearInterval(timer);
  }, [revealed]);

  if (!loaded || !saved) {
    return (
      <PageShell>
        <p className="lead">결과를 불러오는 중이에요.</p>
      </PageShell>
    );
  }

  const { input, result } = saved;
  const badge = badgeForTopPercent(result.adjustedTopPercent);
  const jobName = findJob(input.categoryId, input.jobId)?.name ?? '직무';
  const ageLabel = findAgeBand(input.ageBand)?.label ?? '';
  const net = calculateNetPay({
    annualGross: input.salary,
    dependents: 1,
    childrenUnder20: 0,
    monthlyNonTaxable: 200_000,
  });
  const diff = input.salary - result.median;
  const companyLabel = COMPANY_GROUPS.find((group) => group.id === result.companyGroup?.label)?.label;

  const goDetail = async (path: string) => {
    if (moving) return;
    setMoving(true);
    if (canOfferInterstitial()) await showTransitionInterstitial();
    navigate(path);
  };

  if (!revealed) {
    return (
      <main className="page page--reveal">
        <RankReveal
          topPercent={result.topPercent}
          source={result.source}
          sourceLabel={result.sourceLabel}
          onDone={() => setRevealed(true)}
        />
      </main>
    );
  }

  return (
    <PageShell title="내 연봉 등수" backTo="/">
      <section
        className="badge-card"
        style={{ background: badge.background, color: badge.color }}
        aria-label={`연봉 계급 ${badge.name}`}
      >
        <span className="badge-card__emoji">{badge.emoji}</span>
        <strong className="badge-card__name">{badge.name}</strong>
        <p className="badge-card__copy">{badge.copy}</p>
        <span className="badge-card__basis">
          {ageLabel} · {input.years}년차 보정 기준 상위 {formatTopPercent(result.adjustedTopPercent)}%
        </span>
      </section>

      <section className="rank-card">
        <p className="rank-card__scope">{result.scopeLabel} 중</p>
        <p className="rank-card__percent">
          상위 <strong>{formatTopPercent(result.topPercent)}%</strong>
        </p>
        <p className="rank-card__compare">
          같은 조건 중앙값 {formatWon(result.median)}보다{' '}
          <strong>
            {formatWon(Math.abs(diff))} {diff >= 0 ? '높아요' : '낮아요'}
          </strong>
        </p>
        <div className="stat-grid">
          <div>
            <span>중앙값</span>
            <strong>{formatWon(result.median)}</strong>
          </div>
          <div>
            <span>평균</span>
            <strong>{formatWon(result.mean)}</strong>
          </div>
          <div>
            <span>내 총보상</span>
            <strong>{formatWon(input.salary)}</strong>
          </div>
        </div>
        <SourceBadge source={result.source} label={result.sourceLabel} />
        <p className="source-detail">{result.sourceDetail}</p>
        {result.clamped ? (
          <p className="source-detail">입력한 금액이 집계 범위를 벗어나 통계에는 허용 범위 안의 값으로 반영했어요.</p>
        ) : null}
        {result.replacedPrevious ? (
          <p className="source-detail">이 기기의 이전 제출은 새 입력으로 바꿨어요.</p>
        ) : null}
        {!saved.synced ? (
          <p className="source-detail">집계 서버에 연결하지 못해 이번 결과는 기준 통계로 계산했어요. 제출은 통계에 반영되지 않았어요.</p>
        ) : null}
        {result.scope === 'category' && result.source === 'nts' ? (
          <p className="source-detail">직무별 제출이 아직 적어 직군 대분류 기준으로 보여드려요.</p>
        ) : null}
      </section>

      <div className="stack">
        <Button display="full" size="xlarge" onClick={() => navigate('/share')}>
          공유 카드 만들기
        </Button>
        <Button display="full" size="large" variant="weak" onClick={() => navigate('/submit')}>
          조건 바꿔서 배지 다시 뽑기
        </Button>
      </div>

      <section className="card">
        <div className="card__head">
          <h2>실수령액 미리보기</h2>
          <button type="button" className="text-link" onClick={() => navigate(`/calculator?salary=${Math.round(input.salary / 10_000)}`)}>
            자세히
          </button>
        </div>
        <p className="big-number">월 {formatWon(net.monthlyNet)}</p>
        <p className="muted">부양가족 본인 1명, 월 비과세 20만 원 기준의 참고 금액이에요.</p>
      </section>

      <section className="detail-links">
        <h2>더 자세히 보기</h2>
        {offerAd ? <p className="ad-notice">{INTERSTITIAL_NOTICE}</p> : null}
        <button type="button" className="link-row" disabled={moving} onClick={() => void goDetail('/distribution')}>
          <span>
            <strong>📊 연봉 분포 리포트</strong>
            <small>히스토그램, 상자그림, 인접 직무 비교</small>
          </span>
          <span aria-hidden="true">›</span>
        </button>
        <button type="button" className="link-row" disabled={moving} onClick={() => void goDetail('/league')}>
          <span>
            <strong>🏅 익명 리그</strong>
            <small>
              {`${jobName} ${input.years}년차 리그에서 내 위치`}
            </small>
          </span>
          <span aria-hidden="true">›</span>
        </button>
        <button type="button" className="link-row" disabled={moving} onClick={() => void goDetail('/job-change')}>
          <span>
            <strong>🧭 이직 예상 레인지</strong>
            <small>
              하위 25% {formatWon(result.p25)} · 상위 25% {formatWon(result.p75)}
            </small>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      </section>

      {result.companyGroup && companyLabel ? (
        <section className="card">
          <h2>{companyLabel} 비교</h2>
          <p className="muted">
            같은 직무의 {companyLabel} 제출 {result.companyGroup.count}건 중앙값은 {formatWon(result.companyGroup.median)}이에요.
          </p>
        </section>
      ) : null}

      <button type="button" className="text-link text-link--center" onClick={() => navigate('/privacy')}>
        개인정보 처리방침
      </button>

      <BannerAdSlot />
    </PageShell>
  );
}

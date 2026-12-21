import { useEffect, useState } from 'react';
import { Button } from '@toss/tds-mobile';
import { useNavigate } from 'react-router-dom';
import { BannerAdSlot } from '../components/BannerAdSlot';
import { TossMiniAppBadge } from '../components/TossMiniAppBadge';
import { badgeForTopPercent } from '../data/rank_badges';
import { restoreResult, type SavedResult } from '../services/session';
import { formatTopPercent } from '../../shared/distribution';
import { findJob } from '../../shared/ontology';

export function HomePage() {
  const navigate = useNavigate();
  const [last, setLast] = useState<SavedResult | null>(null);

  useEffect(() => {
    void restoreResult().then(setLast);
  }, []);

  const badge = last ? badgeForTopPercent(last.result.adjustedTopPercent) : null;

  return (
    <main className="page page--home">
      <section className="hero">
        <p className="hero__eyebrow">가입 없이 30초</p>
        <h1 className="hero__title">
          내 연봉,
          <br />
          전국에서 몇 등일까?
        </h1>
        <p className="hero__desc">
          직군과 연차, 총보상을 익명으로 넣으면 같은 조건에서 상위 몇 %인지 바로 알려드려요.
        </p>
      </section>

      {last && badge ? (
        <button type="button" className="last-card" onClick={() => navigate('/result?replay=0')}>
          <span className="last-card__emoji">{badge.emoji}</span>
          <span className="last-card__body">
            <strong>
              {badge.name} · 상위 {formatTopPercent(last.result.topPercent)}%
            </strong>
            <span>
              {findJob(last.input.categoryId, last.input.jobId)?.name} {last.input.years}년차 · 지난 결과 다시 보기
            </span>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      ) : null}

      <div className="stack">
        <Button display="full" size="xlarge" onClick={() => navigate('/submit')}>
          내 연봉 등수 확인하기
        </Button>
        <Button display="full" size="xlarge" variant="weak" onClick={() => navigate('/calculator')}>
          실수령액 계산하기
        </Button>
      </div>

      <section className="menu-grid" aria-label="더 보기">
        <button type="button" className="menu-card" onClick={() => navigate('/monthly')}>
          <span>📅</span>
          <strong>월간 리포트</strong>
          <small>직군별 연봉 요약</small>
        </button>
        <button type="button" className="menu-card" onClick={() => navigate(last ? '/distribution' : '/submit')}>
          <span>📊</span>
          <strong>분포 리포트</strong>
          <small>{last ? '히스토그램과 상자그림' : '내 연봉 제출 후 공개'}</small>
        </button>
        <button type="button" className="menu-card" onClick={() => navigate(last ? '/league' : '/submit')}>
          <span>🏅</span>
          <strong>익명 리그</strong>
          <small>같은 조건끼리의 위치</small>
        </button>
        <button type="button" className="menu-card" onClick={() => navigate(last ? '/job-change' : '/submit')}>
          <span>🧭</span>
          <strong>이직 레인지</strong>
          <small>예상 연봉 범위</small>
        </button>
      </section>

      <section className="notice">
        <strong>개인정보는 최소한만 다뤄요</strong>
        <p>이름, 이메일, 회사명은 받지 않아요. 제출한 값은 비식별 통계로만 집계해요.</p>
        <button type="button" className="text-link" onClick={() => navigate('/privacy')}>
          개인정보 처리방침 보기
        </button>
      </section>

      <BannerAdSlot />
      <TossMiniAppBadge />
    </main>
  );
}

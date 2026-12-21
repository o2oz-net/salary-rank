import { useEffect, useRef, useState } from 'react';
import { Button } from '@toss/tds-mobile';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../components/PageShell';
import { badgeForTopPercent } from '../data/rank_badges';
import { restoreResult, type SavedResult } from '../services/session';
import {
  drawMemeCard,
  drawSimpleCard,
  saveCanvasImage,
  shareResultText,
  type CardContent,
} from '../services/shareCard';
import { findJob } from '../../shared/ontology';

type CardType = 'simple' | 'meme';

export function SharePage() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [saved, setSaved] = useState<SavedResult | null>(null);
  const [type, setType] = useState<CardType>('meme');
  const [showSalary, setShowSalary] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void restoreResult().then((value) => {
      if (!value) navigate('/submit', { replace: true });
      setSaved(value);
    });
  }, [navigate]);

  const content: CardContent | null = saved
    ? {
        badge: badgeForTopPercent(saved.result.adjustedTopPercent),
        topPercent: saved.result.topPercent,
        jobName: findJob(saved.input.categoryId, saved.input.jobId)?.name ?? '직무',
        years: saved.input.years,
        salary: saved.input.salary,
        showSalary,
        sourceLabel: saved.result.sourceLabel,
      }
    : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !content) return;
    if (type === 'meme') drawMemeCard(canvas, content);
    else drawSimpleCard(canvas, content);
  });

  if (!content) {
    return (
      <PageShell title="공유 카드">
        <p className="lead">카드를 준비하는 중이에요.</p>
      </PageShell>
    );
  }

  return (
    <PageShell title="공유 카드" backTo="/result?replay=0">
      <div className="segmented" role="tablist" aria-label="카드 종류">
        <button
          type="button"
          role="tab"
          aria-selected={type === 'meme'}
          className={type === 'meme' ? 'segmented__item segmented__item--active' : 'segmented__item'}
          onClick={() => setType('meme')}
        >
          4컷 밈 카드
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={type === 'simple'}
          className={type === 'simple' ? 'segmented__item segmented__item--active' : 'segmented__item'}
          onClick={() => setType('simple')}
        >
          등수 카드
        </button>
      </div>

      <div className="share-preview">
        <canvas ref={canvasRef} aria-label="공유 카드 미리보기" />
      </div>

      <label className="consent">
        <input type="checkbox" checked={showSalary} onChange={(event) => setShowSalary(event.target.checked)} />
        <span>카드에 연봉 금액 표시하기 · 기본은 금액을 숨겨요</span>
      </label>

      <div className="stack">
        <Button
          display="full"
          size="xlarge"
          onClick={() => {
            void shareResultText(content).then((outcome) => {
              if (outcome === 'copied') setMessage('공유 문구를 복사했어요.');
              if (outcome === 'shared') setMessage('공유 화면을 열었어요.');
            });
          }}
        >
          공유하기
        </Button>
        <Button
          display="full"
          size="large"
          variant="weak"
          onClick={() => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            void saveCanvasImage(canvas, `연봉등수-${type === 'meme' ? '4컷' : '카드'}.png`).then((outcome) => {
              setMessage(outcome === 'saved' ? '이미지를 저장했어요.' : '이미지를 내려받았어요.');
            });
          }}
        >
          이미지 저장
        </Button>
      </div>
      {message ? (
        <p className="success" role="status">
          {message}
        </p>
      ) : null}
      <p className="muted center">카드에는 백분위, 직무, 연차만 기본으로 들어가요.</p>
    </PageShell>
  );
}

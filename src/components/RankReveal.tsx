import { useEffect, useRef, useState } from 'react';
import type { SourceKind } from '../../shared/distribution';
import { formatTopPercent } from '../../shared/distribution';
import { hapticSuccess } from '../services/haptics';
import { REVEAL_DURATION_MS } from '../config/reveal';
import { SourceBadge } from './SourceBadge';

export { REVEAL_DURATION_MS };

type Props = {
  topPercent: number;
  source: SourceKind;
  sourceLabel: string;
  onDone: () => void;
};

function gaugeColor(progress: number): string {
  if (progress < 0.35) return '#B0B8C1';
  if (progress < 0.75) return '#3182F6';
  return '#F5B800';
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function RankReveal({ topPercent, source, sourceLabel, onDone }: Props) {
  const standing = Math.min(1, Math.max(0, (100 - topPercent) / 100));
  const [display, setDisplay] = useState(86);
  const [fill, setFill] = useState(0);
  const [settled, setSettled] = useState(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      setDisplay(topPercent);
      setFill(standing);
      setSettled(true);
      hapticSuccess();
      window.setTimeout(() => onDoneRef.current(), 280);
    };

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finish();
      return;
    }

    const started = performance.now();
    let frame = 0;
    const spinValues = [86, 54, 31, 67, 42, 18, 73, 29];

    const tick = (now: number) => {
      const elapsed = now - started;
      const t = Math.min(1, elapsed / REVEAL_DURATION_MS);
      if (t >= 1) {
        finish();
        return;
      }
      if (t < 0.55) {
        const index = Math.floor(elapsed / 70) % spinValues.length;
        setDisplay(spinValues[index]);
      } else {
        const local = easeOutCubic((t - 0.55) / 0.45);
        const from = spinValues[Math.floor(((0.55 * REVEAL_DURATION_MS) / 70)) % spinValues.length];
        setDisplay(Math.round((from + (topPercent - from) * local) * 10) / 10);
      }
      setFill(standing * easeOutCubic(t));
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [standing, topPercent]);

  const skip = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setDisplay(topPercent);
    setFill(standing);
    setSettled(true);
    hapticSuccess();
    onDoneRef.current();
  };

  return (
    <button
      type="button"
      className={`reveal ${settled ? 'reveal--settled' : ''}`}
      onClick={skip}
      aria-label="등수 공개 연출 건너뛰기"
    >
      <p className="reveal__eyebrow">같은 조건에서 내 연봉은</p>
      <div className={`reveal__number ${settled ? 'reveal__number--pop' : ''}`} aria-live="polite">
        <span className="reveal__prefix">상위</span>
        <span className="reveal__digits">{formatTopPercent(Math.round(display * 10) / 10)}</span>
        <span className="reveal__suffix">%</span>
      </div>
      <div className="gauge" aria-hidden="true">
        <div
          className="gauge__fill"
          style={{ width: `${Math.round(fill * 100)}%`, background: gaugeColor(fill) }}
        />
      </div>
      <div className="gauge__legend" aria-hidden="true">
        <span>하위</span>
        <span>상위</span>
      </div>
      <p className="reveal__hint">{settled ? '등수가 확정됐어요' : '화면을 누르면 바로 결과를 볼 수 있어요'}</p>
      <div className="reveal__source">
        <SourceBadge source={source} label={sourceLabel} />
      </div>
    </button>
  );
}

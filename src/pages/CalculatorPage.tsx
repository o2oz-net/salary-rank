import { useEffect, useMemo, useState } from 'react';
import { Button } from '@toss/tds-mobile';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BannerAdSlot } from '../components/BannerAdSlot';
import { PageShell } from '../components/PageShell';
import { ACCOUNTANT_BADGE, TAX_STICKERS } from '../data/taxStickers';
import { calculateNetPay } from '../domain/netPay';
import { loadStickers, restoreResult, saveStickers } from '../services/session';
import { hapticTap } from '../services/haptics';
import { formatWon } from '../../shared/distribution';

export function CalculatorPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [salaryManwon, setSalaryManwon] = useState(params.get('salary') ?? '5000');
  const [dependents, setDependents] = useState(1);
  const [children, setChildren] = useState(0);
  const [nonTaxable, setNonTaxable] = useState(20);
  const [stickers, setStickers] = useState<string[]>([]);

  useEffect(() => {
    void loadStickers().then(setStickers);
    if (params.get('salary')) return;
    void restoreResult().then((saved) => {
      if (saved) setSalaryManwon(String(Math.round(saved.input.salary / 10_000)));
    });
  }, [params]);

  const annual = (Number(salaryManwon.replace(/[^\d]/g, '')) || 0) * 10_000;
  const result = useMemo(
    () =>
      calculateNetPay({
        annualGross: annual,
        dependents,
        childrenUnder20: children,
        monthlyNonTaxable: nonTaxable * 10_000,
      }),
    [annual, dependents, children, nonTaxable],
  );

  const toggleSticker = (id: string) => {
    hapticTap();
    setStickers((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      void saveStickers(next);
      return next;
    });
  };

  const complete = TAX_STICKERS.every((sticker) => stickers.includes(sticker.id));
  const deductions = [
    ['국민연금', result.pension],
    ['건강보험', result.health],
    ['장기요양보험', result.longTermCare],
    ['고용보험', result.employment],
    ['소득세', result.incomeTax],
    ['지방소득세', result.localTax],
  ] as const;

  return (
    <PageShell title="실수령액 계산기" backTo="/">
      <p className="lead">세전 연봉으로 월 실수령액을 계산해요. 계산한 연봉으로 내 등수도 이어서 확인할 수 있어요.</p>

      <label className="field">
        <span className="field__label">세전 연봉</span>
        <div className="input-suffix">
          <input
            inputMode="numeric"
            value={salaryManwon ? Number(salaryManwon.replace(/[^\d]/g, '')).toLocaleString('ko-KR') : ''}
            onChange={(event) => setSalaryManwon(event.target.value.replace(/[^\d]/g, '').slice(0, 7))}
            aria-label="세전 연봉, 만 원 단위"
          />
          <span>만 원</span>
        </div>
      </label>

      <div className="field-row">
        <label className="field">
          <span className="field__label">부양가족 · 본인 포함</span>
          <select value={dependents} onChange={(event) => setDependents(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <option key={count} value={count}>
                {count}명
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">20세 이하 자녀</span>
          <select value={children} onChange={(event) => setChildren(Number(event.target.value))}>
            {[0, 1, 2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count}명
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span className="field__label">월 비과세액 · 식대 등</span>
        <div className="input-suffix">
          <input
            inputMode="numeric"
            value={nonTaxable}
            onChange={(event) => setNonTaxable(Math.min(100, Number(event.target.value.replace(/[^\d]/g, '')) || 0))}
            aria-label="월 비과세액, 만 원 단위"
          />
          <span>만 원</span>
        </div>
      </label>

      <section className="net-card">
        <span>예상 월 실수령액</span>
        <strong>{annual > 0 ? formatWon(result.monthlyNet) : '-'}</strong>
        <small>연 {annual > 0 ? formatWon(result.annualNet) : '-'}</small>
      </section>

      <section className="card">
        <h2>월 공제 내역</h2>
        <ul className="compare-list">
          {deductions.map(([label, value]) => (
            <li key={label}>
              <span>{label}</span>
              <strong>{value.toLocaleString('ko-KR')}원</strong>
            </li>
          ))}
          <li className="compare-list__me">
            <span>공제 합계</span>
            <strong>{result.monthlyDeduction.toLocaleString('ko-KR')}원</strong>
          </li>
        </ul>
        <p className="source-detail">
          2026년 근로자 부담 요율을 가정한 참고용 계산이에요. 국민연금 4.75%, 건강보험 3.595%, 고용보험 0.9%를 적용했고 실제 급여명세서와 다를 수 있어요.
        </p>
      </section>

      <Button
        display="full"
        size="xlarge"
        disabled={annual <= 0}
        onClick={() => navigate(`/submit?salary=${Math.round(annual / 10_000)}`)}
      >
        이 연봉으로 내 등수 확인하기
      </Button>

      <section className="card sticker-section">
        <div className="card__head">
          <h2>연말정산 절세 스티커</h2>
          <span className="muted">
            {stickers.filter((id) => TAX_STICKERS.some((sticker) => sticker.id === id)).length}/{TAX_STICKERS.length}
          </span>
        </div>
        <p className="muted">공제 항목을 하나 확인할 때마다 스티커를 받아요. 스티커는 이 기기에만 저장돼요.</p>
        <div className="sticker-grid">
          {TAX_STICKERS.map((sticker) => {
            const owned = stickers.includes(sticker.id);
            return (
              <button
                type="button"
                key={sticker.id}
                className={`sticker ${owned ? 'sticker--owned' : ''}`}
                aria-pressed={owned}
                onClick={() => toggleSticker(sticker.id)}
              >
                <span className="sticker__emoji">{owned ? sticker.emoji : '❔'}</span>
                <strong>{sticker.name}</strong>
                <small>{sticker.description}</small>
                <span className="sticker__state">{owned ? '확인 완료' : '확인하고 받기'}</span>
              </button>
            );
          })}
        </div>
        {complete ? (
          <div className="accountant-badge">
            <span>{ACCOUNTANT_BADGE.emoji}</span>
            <div>
              <strong>{ACCOUNTANT_BADGE.name}</strong>
              <small>{ACCOUNTANT_BADGE.copy}</small>
            </div>
          </div>
        ) : null}
      </section>

      <BannerAdSlot />
    </PageShell>
  );
}

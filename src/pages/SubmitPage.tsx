import { useMemo, useState } from 'react';
import { Button } from '@toss/tds-mobile';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageShell } from '../components/PageShell';
import { submitSalary } from '../services/api';
import { acknowledgePrivacy, restoreResult, setCurrentResult } from '../services/session';
import {
  AGE_BANDS,
  CATEGORIES,
  COMPANY_GROUPS,
  findCategory,
} from '../../shared/ontology';
import { useEffect } from 'react';

function parseManwon(value: string): number {
  const digits = value.replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

export function SubmitPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [categoryId, setCategoryId] = useState(CATEGORIES[0].id);
  const [jobId, setJobId] = useState(CATEGORIES[0].jobs[0].id);
  const [years, setYears] = useState('3');
  const [ageBand, setAgeBand] = useState('30s');
  const [salaryManwon, setSalaryManwon] = useState(params.get('salary') ?? '');
  const [companyGroup, setCompanyGroup] = useState('none');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const jobs = useMemo(() => findCategory(categoryId)?.jobs ?? [], [categoryId]);

  useEffect(() => {
    void restoreResult().then((saved) => {
      if (!saved) return;
      setCategoryId(saved.input.categoryId);
      setJobId(saved.input.jobId);
      setYears(String(saved.input.years));
      setAgeBand(saved.input.ageBand);
      setCompanyGroup(saved.input.companyGroup);
      if (!params.get('salary')) {
        setSalaryManwon(String(Math.round(saved.input.salary / 10_000)));
      }
    });
  }, [params]);

  const salary = parseManwon(salaryManwon) * 10_000;

  const onSubmit = async () => {
    setError('');
    const yearsNumber = Number(years);
    if (!Number.isInteger(yearsNumber) || yearsNumber < 0 || yearsNumber > 50) {
      setError('연차는 0년부터 50년 사이로 입력해 주세요.');
      return;
    }
    if (salary < 1_000_000 || salary > 3_000_000_000) {
      setError('총보상은 100만 원부터 30억 원 사이로 입력해 주세요.');
      return;
    }
    if (!agreed) {
      setError('개인정보 처리방침을 확인하고 동의해 주세요.');
      return;
    }

    const input = { categoryId, jobId, years: yearsNumber, ageBand, salary, companyGroup };
    setSubmitting(true);
    try {
      await acknowledgePrivacy();
      const outcome = await submitSalary(input);
      setCurrentResult({ input, result: outcome.result, synced: outcome.synced, savedAt: Date.now() });
      navigate('/result', { replace: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '제출하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell title="연봉 정보 입력" backTo="/">
      <p className="lead">가입과 인증 없이 입력해요. 같은 기기에서 다시 제출하면 이전 제출을 새 값으로 바꿔요.</p>

      <fieldset className="field">
        <legend>직군</legend>
        <div className="chips">
          {CATEGORIES.map((category) => (
            <button
              type="button"
              key={category.id}
              className={`chip ${category.id === categoryId ? 'chip--active' : ''}`}
              aria-pressed={category.id === categoryId}
              onClick={() => {
                setCategoryId(category.id);
                setJobId(category.jobs[0].id);
              }}
            >
              {category.emoji} {category.name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>직무</legend>
        <div className="chips">
          {jobs.map((job) => (
            <button
              type="button"
              key={job.id}
              className={`chip ${job.id === jobId ? 'chip--active' : ''}`}
              aria-pressed={job.id === jobId}
              onClick={() => setJobId(job.id)}
            >
              {job.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="field-row">
        <label className="field">
          <span className="field__label">연차</span>
          <div className="input-suffix">
            <input
              inputMode="numeric"
              value={years}
              onChange={(event) => setYears(event.target.value.replace(/[^\d]/g, '').slice(0, 2))}
              aria-label="연차"
            />
            <span>년</span>
          </div>
        </label>
        <label className="field">
          <span className="field__label">연령대</span>
          <select value={ageBand} onChange={(event) => setAgeBand(event.target.value)} aria-label="연령대">
            {AGE_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span className="field__label">총보상 · 연봉 + 상여 + 주식</span>
        <div className="input-suffix">
          <input
            inputMode="numeric"
            placeholder="예: 5,000"
            value={salaryManwon ? Number(parseManwon(salaryManwon)).toLocaleString('ko-KR') : ''}
            onChange={(event) => setSalaryManwon(event.target.value.replace(/[^\d]/g, '').slice(0, 7))}
            aria-label="총보상, 만 원 단위"
          />
          <span>만 원</span>
        </div>
        <div className="quick-amounts">
          {[3000, 4000, 5000, 6000, 8000, 10000].map((amount) => (
            <button type="button" key={amount} className="quick" onClick={() => setSalaryManwon(String(amount))}>
              {amount.toLocaleString('ko-KR')}
            </button>
          ))}
        </div>
      </label>

      <label className="field">
        <span className="field__label">회사군 · 선택</span>
        <select value={companyGroup} onChange={(event) => setCompanyGroup(event.target.value)}>
          {COMPANY_GROUPS.map((group) => (
            <option key={group.id} value={group.id}>
              {group.label}
            </option>
          ))}
        </select>
        <span className="field__help">회사명은 입력하지 않아요.</span>
      </label>

      <label className="consent">
        <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
        <span>
          입력한 정보가 비식별 통계로 집계되는 것에 동의해요.{' '}
          <button type="button" className="text-link" onClick={() => navigate('/privacy')}>
            개인정보 처리방침
          </button>
        </span>
      </label>

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="bottom-action">
        <Button display="full" size="xlarge" loading={submitting} disabled={submitting} onClick={() => void onSubmit()}>
          내 등수 확인하기
        </Button>
      </div>
    </PageShell>
  );
}

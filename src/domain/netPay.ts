/**
 * 실수령액 참고 계산.
 * 2026년 근로자 부담 요율 가정을 사용합니다.
 * 국민연금 4.75%, 건강보험 3.595%, 장기요양보험은 건강보험료의 13.14%, 고용보험 0.9%.
 * 실제 원천징수액은 부양가족, 비과세, 회사 규정에 따라 달라집니다.
 */
export const INSURANCE_RATES = {
  pension: 0.0475,
  health: 0.03595,
  longTermCareOfHealth: 0.1314,
  employment: 0.009,
} as const;

export const PENSION_MONTHLY_CAP = 6_370_000;
export const PENSION_MONTHLY_FLOOR = 400_000;

export type NetPayInput = {
  annualGross: number;
  dependents: number;
  childrenUnder20: number;
  monthlyNonTaxable: number;
};

export type NetPayResult = {
  annualGross: number;
  monthlyGross: number;
  pension: number;
  health: number;
  longTermCare: number;
  employment: number;
  incomeTax: number;
  localTax: number;
  monthlyDeduction: number;
  monthlyNet: number;
  annualNet: number;
};

function earnedIncomeDeduction(gross: number): number {
  if (gross <= 5_000_000) return gross * 0.7;
  if (gross <= 15_000_000) return 3_500_000 + (gross - 5_000_000) * 0.4;
  if (gross <= 45_000_000) return 7_500_000 + (gross - 15_000_000) * 0.15;
  if (gross <= 100_000_000) return 12_000_000 + (gross - 45_000_000) * 0.05;
  return Math.min(20_000_000, 14_750_000 + (gross - 100_000_000) * 0.02);
}

function incomeTaxOnBase(base: number): number {
  if (base <= 0) return 0;
  if (base <= 14_000_000) return base * 0.06;
  if (base <= 50_000_000) return base * 0.15 - 1_260_000;
  if (base <= 88_000_000) return base * 0.24 - 5_760_000;
  if (base <= 150_000_000) return base * 0.35 - 15_440_000;
  if (base <= 300_000_000) return base * 0.38 - 19_940_000;
  if (base <= 500_000_000) return base * 0.4 - 25_940_000;
  if (base <= 1_000_000_000) return base * 0.42 - 35_940_000;
  return base * 0.45 - 65_940_000;
}

function earnedIncomeTaxCredit(calculatedTax: number, gross: number): number {
  let credit = calculatedTax <= 1_300_000 ? calculatedTax * 0.55 : 715_000 + (calculatedTax - 1_300_000) * 0.3;
  let limit = 740_000;
  if (gross > 33_000_000 && gross <= 70_000_000) {
    limit = Math.max(660_000, 740_000 - (gross - 33_000_000) * 0.008);
  } else if (gross > 70_000_000 && gross <= 120_000_000) {
    limit = Math.max(500_000, 660_000 - (gross - 70_000_000) * 0.5);
  } else if (gross > 120_000_000) {
    limit = Math.max(200_000, 500_000 - (gross - 120_000_000) * 0.5);
  }
  credit = Math.min(credit, limit);
  return credit;
}

export function calculateNetPay(input: NetPayInput): NetPayResult {
  const annualGross = Math.max(0, input.annualGross);
  const monthlyGross = annualGross / 12;
  const monthlyNonTaxable = Math.min(Math.max(0, input.monthlyNonTaxable), monthlyGross);
  const monthlyTaxable = Math.max(0, monthlyGross - monthlyNonTaxable);

  const pensionBase = Math.min(PENSION_MONTHLY_CAP, Math.max(PENSION_MONTHLY_FLOOR, monthlyTaxable));
  const pension = monthlyTaxable > 0 ? Math.floor((pensionBase * INSURANCE_RATES.pension) / 10) * 10 : 0;
  const health = Math.floor((monthlyTaxable * INSURANCE_RATES.health) / 10) * 10;
  const longTermCare = Math.floor((health * INSURANCE_RATES.longTermCareOfHealth) / 10) * 10;
  const employment = Math.floor((monthlyTaxable * INSURANCE_RATES.employment) / 10) * 10;

  const annualTaxableGross = monthlyTaxable * 12;
  const annualInsurance = (pension + health + longTermCare + employment) * 12;
  const dependents = Math.max(1, Math.floor(input.dependents));
  const children = Math.max(0, Math.floor(input.childrenUnder20));

  const incomeAmount = Math.max(0, annualTaxableGross - earnedIncomeDeduction(annualTaxableGross));
  const personalDeduction = dependents * 1_500_000;
  const taxBase = Math.max(0, incomeAmount - personalDeduction - annualInsurance);
  const calculated = incomeTaxOnBase(taxBase);
  let determined = Math.max(0, calculated - earnedIncomeTaxCredit(calculated, annualTaxableGross));

  if (children === 1) determined = Math.max(0, determined - 250_000);
  if (children === 2) determined = Math.max(0, determined - 550_000);
  if (children >= 3) determined = Math.max(0, determined - 550_000 - (children - 2) * 400_000);

  const incomeTax = Math.floor(determined / 12 / 10) * 10;
  const localTax = Math.floor((incomeTax * 0.1) / 10) * 10;
  const monthlyDeduction = pension + health + longTermCare + employment + incomeTax + localTax;
  const monthlyNet = Math.max(0, Math.round(monthlyGross - monthlyDeduction));

  return {
    annualGross,
    monthlyGross: Math.round(monthlyGross),
    pension,
    health,
    longTermCare,
    employment,
    incomeTax,
    localTax,
    monthlyDeduction,
    monthlyNet,
    annualNet: monthlyNet * 12,
  };
}

export type Job = {
  id: string;
  name: string;
  /** 전국 근로소득 분포 대비 직무 중앙값 배수. 직군별 공개 임금 수준을 반영한 추정치 */
  factor: number;
};

export type Category = {
  id: string;
  name: string;
  emoji: string;
  jobs: Job[];
};

/** 직군 대분류 10개, 직무 40개. 코드와 분리된 데이터로 관리합니다. */
export const CATEGORIES: Category[] = [
  {
    id: 'it',
    name: '개발·IT',
    emoji: '💻',
    jobs: [
      { id: 'backend', name: '백엔드 개발', factor: 1.32 },
      { id: 'frontend', name: '프론트엔드 개발', factor: 1.24 },
      { id: 'data', name: '데이터·AI', factor: 1.4 },
      { id: 'infra', name: '인프라·보안', factor: 1.3 },
    ],
  },
  {
    id: 'office',
    name: '경영·사무',
    emoji: '🗂️',
    jobs: [
      { id: 'hr', name: '인사·총무', factor: 1.02 },
      { id: 'planning', name: '기획·전략', factor: 1.16 },
      { id: 'admin', name: '일반 사무', factor: 0.92 },
      { id: 'pm', name: '프로젝트 관리', factor: 1.18 },
    ],
  },
  {
    id: 'sales',
    name: '영업·마케팅',
    emoji: '📣',
    jobs: [
      { id: 'b2b_sales', name: 'B2B 영업', factor: 1.12 },
      { id: 'retail_sales', name: '영업 관리', factor: 1.0 },
      { id: 'marketing', name: '마케팅', factor: 1.06 },
      { id: 'md', name: 'MD·상품기획', factor: 1.04 },
    ],
  },
  {
    id: 'design',
    name: '디자인',
    emoji: '🎨',
    jobs: [
      { id: 'ux', name: 'UX·UI 디자인', factor: 1.1 },
      { id: 'graphic', name: '그래픽 디자인', factor: 0.94 },
      { id: 'product_design', name: '제품 디자인', factor: 1.06 },
      { id: 'video', name: '영상·콘텐츠 디자인', factor: 0.96 },
    ],
  },
  {
    id: 'finance',
    name: '금융·회계',
    emoji: '🏦',
    jobs: [
      { id: 'accounting', name: '회계·세무', factor: 1.08 },
      { id: 'banking', name: '은행·금융 영업', factor: 1.28 },
      { id: 'investment', name: '투자·자산운용', factor: 1.55 },
      { id: 'finance_plan', name: '재무', factor: 1.2 },
    ],
  },
  {
    id: 'manufacturing',
    name: '생산·제조',
    emoji: '🏭',
    jobs: [
      { id: 'production', name: '생산·공정', factor: 0.98 },
      { id: 'quality', name: '품질 관리', factor: 1.04 },
      { id: 'engineer', name: '생산기술·설비', factor: 1.16 },
      { id: 'logistics', name: '물류·구매', factor: 0.96 },
    ],
  },
  {
    id: 'health',
    name: '의료·보건',
    emoji: '🩺',
    jobs: [
      { id: 'nurse', name: '간호', factor: 1.08 },
      { id: 'doctor', name: '의사', factor: 2.6 },
      { id: 'therapist', name: '치료·재활', factor: 0.94 },
      { id: 'pharmacist', name: '약사', factor: 1.45 },
    ],
  },
  {
    id: 'education',
    name: '교육·연구',
    emoji: '📚',
    jobs: [
      { id: 'teacher', name: '교사', factor: 1.12 },
      { id: 'instructor', name: '강사·교육 운영', factor: 0.86 },
      { id: 'researcher', name: '연구', factor: 1.22 },
      { id: 'professor', name: '대학 교원', factor: 1.5 },
    ],
  },
  {
    id: 'public',
    name: '공공·공무',
    emoji: '🏛️',
    jobs: [
      { id: 'civil', name: '공무원', factor: 1.06 },
      { id: 'public_corp', name: '공공기관', factor: 1.2 },
      { id: 'military', name: '군인·경찰·소방', factor: 1.08 },
      { id: 'social', name: '사회복지', factor: 0.84 },
    ],
  },
  {
    id: 'service',
    name: '서비스·판매',
    emoji: '🛎️',
    jobs: [
      { id: 'retail', name: '판매·매장', factor: 0.78 },
      { id: 'food', name: '외식·조리', factor: 0.76 },
      { id: 'cs', name: '고객 상담', factor: 0.82 },
      { id: 'hospitality', name: '숙박·여행', factor: 0.84 },
    ],
  },
];

export const EXPERIENCE_BANDS = [
  { id: 'y0', label: '0~2년', min: 0, max: 2, factor: 0.78 },
  { id: 'y3', label: '3~5년', min: 3, max: 5, factor: 0.96 },
  { id: 'y6', label: '6~9년', min: 6, max: 9, factor: 1.12 },
  { id: 'y10', label: '10~14년', min: 10, max: 14, factor: 1.28 },
  { id: 'y15', label: '15년 이상', min: 15, max: 50, factor: 1.4 },
] as const;

export const AGE_BANDS = [
  { id: '20s', label: '20대', factor: 0.84 },
  { id: '30s', label: '30대', factor: 1.08 },
  { id: '40s', label: '40대', factor: 1.22 },
  { id: '50s', label: '50대 이상', factor: 1.12 },
] as const;

export const COMPANY_GROUPS = [
  { id: 'none', label: '선택 안 함' },
  { id: 'large', label: '대기업' },
  { id: 'mid', label: '중견기업' },
  { id: 'small', label: '중소기업' },
  { id: 'startup', label: '스타트업' },
  { id: 'public', label: '공공기관' },
  { id: 'foreign', label: '외국계' },
] as const;

export type ExperienceBandId = (typeof EXPERIENCE_BANDS)[number]['id'];
export type AgeBandId = (typeof AGE_BANDS)[number]['id'];
export type CompanyGroupId = (typeof COMPANY_GROUPS)[number]['id'];

export function findCategory(id: string): Category | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

export function findJob(categoryId: string, jobId: string): Job | undefined {
  return findCategory(categoryId)?.jobs.find((job) => job.id === jobId);
}

export function experienceBandFor(years: number) {
  const clamped = Math.max(0, Math.min(50, Math.floor(years)));
  return (
    EXPERIENCE_BANDS.find((band) => clamped >= band.min && clamped <= band.max) ??
    EXPERIENCE_BANDS[EXPERIENCE_BANDS.length - 1]
  );
}

export function findAgeBand(id: string) {
  return AGE_BANDS.find((band) => band.id === id);
}

export function isCompanyGroup(id: string): id is CompanyGroupId {
  return COMPANY_GROUPS.some((group) => group.id === id);
}

export function categoryFactor(categoryId: string): number {
  const category = findCategory(categoryId);
  if (!category) return 1;
  return category.jobs.reduce((sum, job) => sum + job.factor, 0) / category.jobs.length;
}

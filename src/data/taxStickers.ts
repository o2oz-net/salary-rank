export type TaxSticker = {
  id: string;
  emoji: string;
  name: string;
  description: string;
};

export const TAX_STICKERS: TaxSticker[] = [
  {
    id: 'card',
    emoji: '💳',
    name: '카드 공제 스티커',
    description: '신용카드·체크카드·현금영수증 사용액을 확인해요.',
  },
  {
    id: 'rent',
    emoji: '🏠',
    name: '월세 공제 스티커',
    description: '무주택 세대주의 월세 세액공제 대상인지 확인해요.',
  },
  {
    id: 'irp',
    emoji: '🏦',
    name: 'IRP 스티커',
    description: '연금저축·IRP 납입액의 세액공제를 확인해요.',
  },
  {
    id: 'medical',
    emoji: '💊',
    name: '의료비 스티커',
    description: '본인과 부양가족의 의료비 지출을 확인해요.',
  },
  {
    id: 'education',
    emoji: '🎓',
    name: '교육비 스티커',
    description: '본인·자녀 교육비 공제 항목을 확인해요.',
  },
  {
    id: 'donation',
    emoji: '🤝',
    name: '기부금 스티커',
    description: '기부금 영수증이 반영됐는지 확인해요.',
  },
  {
    id: 'insurance',
    emoji: '🛡️',
    name: '보험료 스티커',
    description: '보장성 보험료 세액공제를 확인해요.',
  },
  {
    id: 'housing',
    emoji: '🔑',
    name: '주택청약 스티커',
    description: '주택청약종합저축 소득공제 대상인지 확인해요.',
  },
];

export const ACCOUNTANT_BADGE = {
  emoji: '🧮',
  name: '우리 집 회계사',
  copy: '공제 항목을 모두 확인했어요',
};

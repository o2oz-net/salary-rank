import type { RankBadge } from '../data/rank_badges';

export type MemePanel = {
  caption: string;
  scene: string;
  face: string;
};

/** 등수 구간별 4컷 템플릿. 캔버스에서 도형과 문구로 그립니다. */
export const MEME_TEMPLATES: Record<RankBadge['id'], MemePanel[]> = {
  royal: [
    { caption: '면접에서의 나', scene: '연봉은 회사 내규에 따르겠습니다', face: '🙂' },
    { caption: '연봉 공개 후의 나', scene: '상위 1%라는 소식을 들음', face: '😎' },
    { caption: '동료의 반응', scene: '점심은 네가 사는 거지?', face: '👀' },
    { caption: '오늘의 결론', scene: '출근이 아깝지 않은 하루', face: '👑' },
  ],
  jackpot: [
    { caption: '면접에서의 나', scene: '처우 협의 가능합니다', face: '🙂' },
    { caption: '연봉 공개 후의 나', scene: '생각보다 잘 받고 있었네', face: '🤩' },
    { caption: '연말정산 날', scene: '환급액 보고 두 번 확인', face: '💰' },
    { caption: '오늘의 결론', scene: '대박임, 인정', face: '🏆' },
  ],
  promotion: [
    { caption: '면접에서의 나', scene: '성실하게 하겠습니다', face: '🙂' },
    { caption: '연봉 공개 후의 나', scene: '상위권이라는 말에 어깨가 펴짐', face: '😌' },
    { caption: '퇴근길', scene: '오늘따라 발걸음이 가벼움', face: '🚶' },
    { caption: '오늘의 결론', scene: '승진 요정 등극', face: '⭐' },
  ],
  average: [
    { caption: '면접에서의 나', scene: '평균 이상은 받고 싶습니다', face: '🙂' },
    { caption: '연봉 공개 후의 나', scene: '딱 중간이구나', face: '😐' },
    { caption: '점심시간', scene: '국밥 한 그릇이면 충분', face: '🍚' },
    { caption: '오늘의 결론', scene: '국민 평균러의 존엄', face: '🧋' },
  ],
  growth: [
    { caption: '면접에서의 나', scene: '배울 수 있다면 좋습니다', face: '🙂' },
    { caption: '연봉 공개 후의 나', scene: '아직은 성장 구간', face: '🥲' },
    { caption: '다음 협상', scene: '자료를 챙겨 다시 이야기하기', face: '📝' },
    { caption: '오늘의 결론', scene: '앞으로는 오르기만 한다', face: '🔥' },
  ],
};

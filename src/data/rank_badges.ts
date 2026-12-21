export type RankBadge = {
  id: 'royal' | 'jackpot' | 'promotion' | 'average' | 'growth';
  /** 이 계급에 들어가기 위한 상위 백분위 상한. 낮을수록 상위 */
  maxTopPercent: number;
  emoji: string;
  name: string;
  copy: string;
  /** 시즌 교체용. 'default'는 상시 계급 */
  season: 'default' | 'year-end';
  color: string;
  background: string;
};

/**
 * 연봉 계급장. 코드와 분리해 시즌마다 교체할 수 있습니다.
 * 판정은 연령·연차 보정 백분위를 사용합니다.
 */
export const RANK_BADGES: RankBadge[] = [
  {
    id: 'royal',
    maxTopPercent: 1,
    emoji: '👑',
    name: '회삿요정',
    copy: '출근이 아깝지 않으시겠네요',
    season: 'default',
    color: '#8A5A00',
    background: '#FFF4D6',
  },
  {
    id: 'jackpot',
    maxTopPercent: 5,
    emoji: '🏆',
    name: '대박임',
    copy: '연말정산 환급액만으로 남의 한 달 월급',
    season: 'default',
    color: '#9A5B00',
    background: '#FFF1D6',
  },
  {
    id: 'promotion',
    maxTopPercent: 25,
    emoji: '⭐',
    name: '승진 요정',
    copy: '남들은 퇴근길에 부러워하는 팀',
    season: 'default',
    color: '#1B64DA',
    background: '#E8F3FF',
  },
  {
    id: 'average',
    maxTopPercent: 75,
    emoji: '🧋',
    name: '국민 평균러',
    copy: '오늘도 국밥 한 그릇의 존엄',
    season: 'default',
    color: '#4E5968',
    background: '#F2F4F6',
  },
  {
    id: 'growth',
    maxTopPercent: 100,
    emoji: '🔥',
    name: '훈훈한 성장세',
    copy: '지금이 바닥이라면, 앞으로는 오르기만 한다는 뜻',
    season: 'default',
    color: '#D9480F',
    background: '#FFF0E8',
  },
];

/** 연말정산 시즌 한정 계급. season을 활성화하면 같은 구간의 표시만 바뀝니다. */
export const SEASONAL_BADGES: RankBadge[] = [
  {
    id: 'jackpot',
    maxTopPercent: 5,
    emoji: '💰',
    name: '환급 미친자',
    copy: '연말정산 환급액만으로 남의 한 달 월급',
    season: 'year-end',
    color: '#9A5B00',
    background: '#FFF1D6',
  },
];

export type SeasonId = RankBadge['season'];

export function activeSeason(date = new Date()): SeasonId {
  const month = date.getMonth() + 1;
  return month === 12 || month === 1 || month === 2 ? 'year-end' : 'default';
}

export function badgesForSeason(season: SeasonId): RankBadge[] {
  return RANK_BADGES.map((badge) => {
    if (season === 'default') return badge;
    return SEASONAL_BADGES.find((item) => item.id === badge.id && item.season === season) ?? badge;
  });
}

export function badgeForTopPercent(topPercent: number, season: SeasonId = activeSeason()): RankBadge {
  const badges = badgesForSeason(season);
  return badges.find((badge) => topPercent <= badge.maxTopPercent) ?? badges[badges.length - 1];
}

export const BADGE_ORDER: RankBadge['id'][] = ['growth', 'average', 'promotion', 'jackpot', 'royal'];

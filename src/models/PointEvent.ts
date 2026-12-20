// 포인트 · 미션 API 응답 모델 (dev swagger [포인트] · [미션] 기준)

export type PointHistoryType = 'EARN' | 'REVOKE' | 'USE' | (string & {});

/**
 * 내역 출처. reason 으로 구조가 갈린다.
 * 모르는 reason 이 올 수 있으므로 화면은 description 으로 대신 표시한다.
 */
export type PointHistorySource = {
  reason: 'MISSION_COMPLETED' | 'RAFFLE_ENTERED' | (string & {});
  /** reason = MISSION_COMPLETED 일 때 */
  mission?: { missionId: string; title: string };
  /** reason = RAFFLE_ENTERED 일 때 */
  raffle?: { raffleId: string; title: string };
};

export type PointHistory = {
  /** 문자열 ID (숫자로 바꾸지 말 것) */
  pointHistoryId: string;
  /** EARN: 적립, REVOKE: 회수, USE: 사용(응모). 모르는 값은 description 으로 표시 */
  type: PointHistoryType;
  description: string;
  /** 부호 있는 변동량 (EARN 양수, REVOKE·USE 음수) */
  amount: number;
  /** 출처를 찾지 못하면 null */
  source?: PointHistorySource | null;
  /** KST LocalDateTime (yyyy-MM-ddTHH:mm:ss, 오프셋 없음) */
  createdAt: string;
};

/** 내역 조회 filterTypes 값 */
export type PointHistoryFilterType = 'EARN' | 'USE' | 'REVOKE';

/** 기간 내 포인트 증감 (/changes) */
export type PointChange = {
  netAmount: number;
  increaseAmount: number;
  decreaseAmount: number;
};

export type PointHistoryPage = {
  contents: PointHistory[];
  cursor: { nextCursor: string | null; hasMore: boolean };
};

export type MissionActivityType =
  | 'STORE_VISIT'
  | 'STORE_REVIEW_REGISTER'
  | 'STORE_REGISTER'
  | (string & {});

export type MissionCondition = {
  activityType: MissionActivityType;
  targetCount: number;
  progressCount: number;
};

export type MissionReward = {
  type: 'POINT' | (string & {});
  ticket: string;
  amount: number;
};

export type Mission = {
  missionId: string;
  title: string;
  /** DAILY: 매일 자정(KST) 초기화 */
  periodType: 'DAILY' | (string & {});
  conditions: MissionCondition[];
  rewards: MissionReward[];
  completedCount: number;
  maxCompletionCount: number;
};

export type MissionGroup = {
  code: string;
  name: string;
  startDateTime: string;
  endDateTime: string;
};

export type MissionGroupMissions = {
  group: MissionGroup;
  missions: Mission[];
};

// ---------------------------------------------------------------------------
// 응모 (GET /v1/raffle-ticket/{raffleTicket}/raffles, POST /v1/raffle-ticket/{raffleTicket}/raffle/{raffleId}/entry)
// ---------------------------------------------------------------------------

/** 응모 1회 비용. 비용 타입은 늘어날 수 있다. 모르는 타입이면 비용 표시만 비운다. */
export type RaffleCost =
  | { type: 'POINT'; pointTicket: string; amount: number }
  | { type: string & {} };

export type Raffle = {
  /** 문자열 ID (숫자로 바꾸지 말 것) */
  raffleId: string;
  title: string;
  description: string | null;
  image: { imageUrl: string; width: number | null; height: number | null } | null;
  /** null 이면 미정 → 추첨 인원 문구를 숨긴다 */
  winnerCount: number | null;
  cost: RaffleCost;
  entry: {
    enterable: boolean;
    /** includeMy=true 일 때만 내려온다 (키 없음 = 미포함, 0 = 응모 없음) */
    myEntryCount?: number;
  };
  /** KST LocalDateTime, 포함 */
  startDateTime: string;
  /** KST LocalDateTime, 미포함 */
  endDateTime: string;
};

// ---------------------------------------------------------------------------
// 당첨 결과 · 수령 정보 (노션 "261124 - 프로모션 당첨 확인 & 수령 정보 API")
// ---------------------------------------------------------------------------

/**
 * 프로모션 지급 방식. 이후 값이 늘어날 수 있으므로 모르는 값은 안전하게 처리한다.
 * - REWARD_KEY: 당첨 키를 내려주는 방식 (POST /reward/claim)
 * - RECIPIENT_INFO: 당첨자에게 수령 정보를 받는 방식 (POST /reward/recipient)
 */
export type PromotionRewardMethod = 'REWARD_KEY' | 'RECIPIENT_INFO' | (string & {});

/** GET /v1/promotion/{code}/my-result */
export type PromotionResult = {
  isWinner: boolean;
  rewardMethod: PromotionRewardMethod;
  /** RECIPIENT_INFO 면 수령 정보를 등록한 상태. 당첨자가 아니면 false */
  claimed: boolean;
  /**
   * 당첨 상품 목록 (운영이 설정한 순서). 비당첨·REWARD_KEY·미설정이면 빈 배열.
   * 서버 배포 전 응답에는 키가 없으므로 optional 로 둔다.
   */
  raffles?: PromotionWonRaffle[];
};

export type PromotionWonRaffle = {
  raffleId: string;
  title: string;
  description: string | null;
  image: { imageUrl: string; width: number | null; height: number | null } | null;
};

/** POST /v1/promotion/{code}/reward/recipient 요청 바디 */
export type RecipientRequest = {
  name: string;
  /** 하이픈 포함 형식만 허용 (예: 010-1234-5678) */
  phoneNumber: string;
  address: {
    /** 필수. 주소 선택 시 GET /v1/addresses/search 로 찾은 우편번호 (최대 10자) */
    zipCode: string;
    address: string;
    /** 필수. 빈 문자열 불가 */
    addressDetail: string;
  };
};

/** 수령 정보 입력 폼 (화면 상태) */
export type RecipientForm = {
  name: string;
  phoneNumber: string;
  /** 주소 검색 결과의 주소(도로명, 없으면 지번)를 그대로 채운다 (직접 입력 없음) */
  address: string;
  /** 주소를 고를 때 함께 조회한 우편번호 */
  zipCode: string;
  addressDetail: string;
  agreedPrivacy: boolean;
};

// ---------------------------------------------------------------------------
// 주소 검색 (GET /v1/addresses/search-by-keyword, 장소·건물명 키워드 검색)
// null 필드는 키 자체가 빠져 내려온다 → optional 로 둔다.
// ---------------------------------------------------------------------------

export type AddressKeywordSearchResult = {
  placeName: string;
  /** 도로명 주소. 없을 수 있다 (예: 교차로) */
  roadAddress?: string | null;
  jibunAddress?: string | null;
  location?: { latitude: number; longitude: number } | null;
};

export type AddressKeywordSearchPage = {
  contents: AddressKeywordSearchResult[];
  cursor: { nextCursor?: string | null; hasMore: boolean };
};

/** 웹 서버 → 클라이언트로 내려주는 검색 결과. address 는 도로명, 없으면 지번 (둘 다 없으면 뺀다) */
export type AddressSearchItem = {
  placeName: string;
  address: string;
  /** address 가 도로명일 때만 보조로 보여주는 지번 */
  jibunAddress: string | null;
};

// ---------------------------------------------------------------------------
// 우편번호 조회 (GET /v1/addresses/search, 주소 검색). 키워드 검색 결과엔 우편번호가 없어서
// 고른 주소로 한 번 더 검색해 우편번호를 얻는다.
// ---------------------------------------------------------------------------

export type AddressSearchResult = {
  zipCode: string;
  address: string;
  jibunAddress?: string | null;
  buildingName?: string | null;
  location?: { latitude: number; longitude: number } | null;
};

export type AddressSearchPage = {
  contents: AddressSearchResult[];
  cursor: { nextCursor?: string | null; hasMore: boolean };
};

/** 주소 검색 레이어에서 고른 결과 (키워드 검색 결과 + 우편번호) */
export type SelectedAddress = AddressSearchItem & { zipCode: string };

export type PointStatus = {
  balance: number;
  todayEarned: number | null;
  raffles: Raffle[] | null;
};

export type MyPointDashboard =
  | ({ view: 'points' } & PointStatus)
  | { view: 'winner'; status: WinnerStatus; prizes: WonPrize[] }
  | { view: 'loser'; raffles: Raffle[]; totalEarned: number | null }
  /** 당첨 발표 후, 응모 이력이 하나도 없는 사용자 */
  | { view: 'notEntered'; totalEarned: number | null };

/** 당첨 경품 (my-result 의 raffles). 알 수 없으면 빈 배열로 온다 */
export type WonPrize = {
  raffleId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
};

/**
 * - needsInfo: RECIPIENT_INFO 이고 아직 등록 전 → 입력 폼
 * - claimed: 이미 등록함 → 제출 완료 (수정 불가)
 * - otherMethod: 수령 정보를 받지 않는 지급 방식(REWARD_KEY·모르는 값) → 별도 안내
 */
export type WinnerStatus = 'needsInfo' | 'claimed' | 'otherMethod';

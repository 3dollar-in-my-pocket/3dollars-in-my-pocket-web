import 'server-only';
import {
  MISSION_GROUP_CODE,
  POINT_TICKET,
  PROMOTION_CODE,
  RAFFLE_TICKET,
} from '@/src/config/PointEvent';
import type {
  AddressKeywordSearchPage,
  AddressSearchPage,
  MissionGroupMissions,
  PointChange,
  PointHistoryFilterType,
  PointHistoryPage,
  PromotionResult,
  Raffle,
  RecipientRequest,
} from '@/src/models/PointEvent';
import { requestWithToken } from '@/src/server/authorizedApi';
import { kstTodayRange } from '@/src/utils/pointEvent';

type Auth = { token: string; userAgent: string | null };

const pointTicketPath = `/api/v1/my/point-ticket/${encodeURIComponent(POINT_TICKET)}`;

export const HISTORY_PAGE_SIZE = 30;

export function fetchPointBalance({ token, userAgent }: Auth) {
  return requestWithToken<{ balance: number }>(`${pointTicketPath}/points`, { token, userAgent });
}

/**
 * 내 포인트 내역. 다음 페이지도 첫 페이지와 같은 filterTypes·sortBy 로 불러야 한다.
 * filterTypes 가 비어 있으면 전체.
 */
export function fetchPointHistories(
  { token, userAgent }: Auth,
  { cursor, filterTypes = [] }: { cursor?: string | null; filterTypes?: PointHistoryFilterType[] } = {}
) {
  const searchParams = new URLSearchParams({
    size: String(HISTORY_PAGE_SIZE),
    sortBy: 'LATEST',
  });
  for (const type of filterTypes) searchParams.append('filterTypes', type);
  if (cursor) searchParams.set('cursor', cursor);
  return requestWithToken<PointHistoryPage>(`${pointTicketPath}/histories`, {
    token,
    userAgent,
    searchParams,
  });
}

export function fetchMissions({ token, userAgent }: Auth) {
  return requestWithToken<MissionGroupMissions>(
    `/api/v1/my/mission-group/${encodeURIComponent(MISSION_GROUP_CODE)}/missions`,
    { token, userAgent }
  );
}

const promotionPath = `/api/v1/promotion/${encodeURIComponent(PROMOTION_CODE)}`;

/**
 * 당첨 결과. 비당첨자도 에러가 아니라 isWinner=false 로 온다.
 * isWinner · rewardMethod · claimed 로 화면을 고른다.
 */
export function fetchMyPromotionResult({ token, userAgent }: Auth) {
  return requestWithToken<PromotionResult>(`${promotionPath}/my-result`, { token, userAgent });
}

/**
 * 기간별 포인트 증감 (increaseAmount 증가분, decreaseAmount 감소분, netAmount 순증감).
 * start 포함, end 미포함, KST LocalDateTime, 최대 15일.
 */
export function fetchPointChange(
  { token, userAgent }: Auth,
  { start, end }: { start: string; end: string }
) {
  return requestWithToken<PointChange>(`${pointTicketPath}/changes`, {
    token,
    userAgent,
    searchParams: new URLSearchParams({ startDateTime: start, endDateTime: end }),
  });
}

const raffleTicketPath = `/api/v1/raffle-ticket/${encodeURIComponent(RAFFLE_TICKET)}`;
const rafflesPath = `${raffleTicketPath}/raffles`;

/** 응모 대상 목록 — 로그인 없이 부른다 (이벤트 소개 페이지 경품 카드) */
export function fetchRaffles({ userAgent }: { userAgent: string | null }, revalidate?: number) {
  return requestWithToken<{ contents: Raffle[] }>(rafflesPath, { token: null, userAgent, revalidate });
}

/** 응모 대상 목록 + 내 응모 횟수 (includeMy=true 라 로그인 필수) */
export function fetchMyRaffles({ token, userAgent }: Auth) {
  return requestWithToken<{ contents: Raffle[] }>(rafflesPath, {
    token,
    userAgent,
    searchParams: new URLSearchParams({ includeMy: 'true' }),
  });
}

export async function fetchPointStatus(session: Auth) {
  const [balance, change, raffles] = await Promise.all([
    fetchPointBalance(session),
    fetchPointChange(session, kstTodayRange()),
    fetchMyRaffles(session),
  ]);
  return { balance, change, raffles };
}

/**
 * 응모 1회 (포인트 차감). requestKey 는 탭 1번에 UUID 1개.
 * 같은 키로 다시 보내면 서버가 409 already_used_point 로 막는다(추가 차감 없음).
 */
export function enterRaffle({ token, userAgent }: Auth, raffleId: string, requestKey: string) {
  return requestWithToken<string>(`${raffleTicketPath}/raffle/${encodeURIComponent(raffleId)}/entry`, {
    method: 'POST',
    token,
    userAgent,
    body: { requestKey },
  });
}

/**
 * 수령 정보 등록 (rewardMethod=RECIPIENT_INFO 전용, 1회만 가능·수정 불가).
 * 대상 당첨자는 토큰으로 식별한다. 이미 등록했으면 409 already_claimed_promotion_reward.
 */
export function submitRecipient({ token, userAgent }: Auth, body: RecipientRequest) {
  return requestWithToken<string>(`${promotionPath}/reward/recipient`, {
    method: 'POST',
    token,
    userAgent,
    body,
  });
}

/** 한 번의 검색 흐름 동안 고정하는 페이지 크기 (커서에 size 가 들어 있어 바꾸면 invalid_cursor) */
export const ADDRESS_PAGE_SIZE = 10;

/** 장소·건물명 키워드로 주소 검색 (커서 페이징, 유저당 1초 10회 제한) */
export function searchAddressesByKeyword(
  { token, userAgent }: Auth,
  { query, cursor }: { query: string; cursor?: string | null }
) {
  const searchParams = new URLSearchParams({ query, size: String(ADDRESS_PAGE_SIZE) });
  if (cursor) searchParams.set('cursor', cursor);
  return requestWithToken<AddressKeywordSearchPage>('/api/v1/addresses/search-by-keyword', {
    token,
    userAgent,
    searchParams,
  });
}

/** 우편번호 조회용 주소 검색 크기 (도로명·지번까지 넣어 검색하므로 보통 1건) */
const ZIP_CODE_SEARCH_SIZE = 10;

/** 주소 검색 (우편번호 포함). 키워드 검색으로 고른 주소의 우편번호를 찾을 때 쓴다 */
export function searchAddresses({ token, userAgent }: Auth, query: string) {
  const searchParams = new URLSearchParams({ query, size: String(ZIP_CODE_SEARCH_SIZE) });
  return requestWithToken<AddressSearchPage>('/api/v1/addresses/search', {
    token,
    userAgent,
    searchParams,
  });
}

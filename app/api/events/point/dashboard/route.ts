import type { NextRequest } from 'next/server';
import { POINT_EVENT_SCHEDULE } from '@/src/config/PointEvent';
import type { MyPointDashboard } from '@/src/models/PointEvent';
import { readRequestAuth, type ApiResult } from '@/src/server/authorizedApi';
import {
  fetchMyPromotionResult,
  fetchMyRaffles,
  fetchPointChange,
  fetchPointStatus,
} from '@/src/server/pointEvent';
import { toRouteResponse } from '@/src/server/routeResponse';
import { hasAnyEntry, isPast, parseDate, toKstLocalDateTime } from '@/src/utils/pointEvent';

type Session = Parameters<typeof fetchPointStatus>[0];

async function loadTotalEarned(session: Session): Promise<number | null> {
  const { startAt, endAt } = POINT_EVENT_SCHEDULE;
  if (!startAt || !endAt) return null;
  const change = await fetchPointChange(session, {
    start: toKstLocalDateTime(parseDate(startAt)),
    // 설정 값은 포함 시각이고 포인트 API의 끝 시각은 미포함이다.
    end: toKstLocalDateTime(new Date(parseDate(endAt).getTime() + 1000)),
  });
  return change.status === 'ok' ? change.data.increaseAmount : null;
}

async function loadDashboard(session: Session): Promise<ApiResult<MyPointDashboard>> {
  if (isPast(POINT_EVENT_SCHEDULE.announceAt)) {
    const [result, raffles] = await Promise.all([
      fetchMyPromotionResult(session),
      fetchMyRaffles(session),
    ]);
    if (result.status !== 'ok') return result;
    if (result.data.isWinner) {
      const status = result.data.rewardMethod === 'RECIPIENT_INFO'
        ? (result.data.claimed ? 'claimed' : 'needsInfo')
        : 'otherMethod';
      return {
        status: 'ok',
        data: {
          view: 'winner',
          prizes: (result.data.raffles ?? []).map((raffle) => ({
            raffleId: raffle.raffleId,
            name: raffle.title,
            description: raffle.description ?? null,
            imageUrl: raffle.image?.imageUrl ?? null,
          })),
          status,
        },
      };
    }
    const raffleList = raffles.status === 'ok' ? raffles.data.contents : [];
    // 응모 목록을 못 불러왔으면 응모 여부를 알 수 없으므로 기존 비당첨 화면을 보여준다.
    if (raffles.status === 'ok' && !hasAnyEntry(raffleList)) {
      return {
        status: 'ok',
        data: { view: 'notEntered', totalEarned: await loadTotalEarned(session) },
      };
    }
    return {
      status: 'ok',
      data: { view: 'loser', raffles: raffleList, totalEarned: await loadTotalEarned(session) },
    };
  }

  const { balance, change, raffles } = await fetchPointStatus(session);
  if (balance.status !== 'ok') return balance;
  return {
    status: 'ok',
    data: {
      view: 'points',
      balance: balance.data.balance,
      todayEarned: change.status === 'ok' ? change.data.increaseAmount : null,
      raffles: raffles.status === 'ok' ? raffles.data.contents : null,
    },
  };
}

export async function GET(request: NextRequest) {
  const { token, userAgent } = readRequestAuth(request);
  const response = toRouteResponse(
    token ? await loadDashboard({ token, userAgent }) : { status: 'unauthorized' }
  );
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

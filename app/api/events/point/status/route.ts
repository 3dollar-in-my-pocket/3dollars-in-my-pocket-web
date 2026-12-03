import { NextRequest, NextResponse } from 'next/server';
import { readRequestAuth } from '@/src/server/authorizedApi';
import { fetchPointStatus } from '@/src/server/pointEvent';
import { unauthorizedResponse } from '@/src/server/routeResponse';

/**
 * 응모 뒤 화면 갱신용: 잔액 · 오늘 적립 · 응모 목록(내 응모 횟수 포함).
 * 잔액만 필수이고 나머지는 실패하면 null 로 내려 기존 값을 유지하게 한다.
 */
async function loadStatus(request: NextRequest) {
  const { token, userAgent } = readRequestAuth(request);
  if (!token) return unauthorizedResponse();

  const { balance, change, raffles } = await fetchPointStatus({ token, userAgent });
  if (
    balance.status === 'unauthorized' ||
    change.status === 'unauthorized' ||
    raffles.status === 'unauthorized'
  ) {
    return unauthorizedResponse();
  }
  if (balance.status === 'error') {
    return NextResponse.json({ status: 'error', message: balance.message }, { status: 502 });
  }
  return NextResponse.json({
    status: 'ok',
    data: {
      balance: balance.data.balance,
      todayEarned: change.status === 'ok' ? change.data.increaseAmount : null,
      raffles: raffles.status === 'ok' ? raffles.data.contents : null,
    },
  });
}

export async function GET(request: NextRequest) {
  const response = await loadStatus(request);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

import type { NextRequest } from 'next/server';
import { readRequestAuth } from '@/src/server/authorizedApi';
import { fetchMissions } from '@/src/server/pointEvent';
import { toRouteResponse, unauthorizedResponse } from '@/src/server/routeResponse';

export async function GET(request: NextRequest) {
  const { token, userAgent } = readRequestAuth(request);
  const response = token
    ? toRouteResponse(await fetchMissions({ token, userAgent }))
    : unauthorizedResponse();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

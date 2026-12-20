import { NextRequest, NextResponse } from 'next/server';
import type { AddressSearchResult } from '@/src/models/PointEvent';
import { readRequestAuth } from '@/src/server/authorizedApi';
import { searchAddresses } from '@/src/server/pointEvent';
import { unauthorizedResponse } from '@/src/server/routeResponse';

const MAX_QUERY_LENGTH = 80;
const NOT_FOUND_MESSAGE = '이 주소의 우편번호를 찾지 못했어요. 다른 검색 결과를 골라 주세요.';

/** 시·도 표기(서울 / 서울특별시)가 달라도 같은 주소로 보도록 첫 단어와 공백을 뺀다 */
function normalize(address: string | null | undefined): string {
  return (address ?? '').trim().split(/\s+/).slice(1).join('');
}

/** 고른 주소와 도로명·지번이 같은 결과를 우선, 없으면 첫 결과 */
function pickZipCode(contents: AddressSearchResult[], query: string): string | null {
  const candidates = contents.filter((item) => item.zipCode?.trim());
  const target = normalize(query);
  const matched = candidates.find(
    (item) => normalize(item.address) === target || normalize(item.jibunAddress) === target
  );
  return (matched ?? candidates[0])?.zipCode.trim() ?? null;
}

/**
 * 우편번호 조회 → GET /v1/addresses/search?query={주소}&size=10
 * 키워드 검색(search-by-keyword) 결과에는 우편번호가 없어서, 고른 주소로 한 번 더 검색한다.
 * 응답: { status: 'ok', data: { zipCode } } | { status: 'unauthorized' }
 *     | { status: 'not_found', message } | { status: 'error', message? }
 */
export async function GET(request: NextRequest) {
  const { token, userAgent } = readRequestAuth(request);
  if (!token) return unauthorizedResponse();

  const query = request.nextUrl.searchParams.get('query')?.trim() ?? '';
  if (!query || query.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { status: 'error', message: '주소를 다시 선택해 주세요.' },
      { status: 400 }
    );
  }

  const result = await searchAddresses({ token, userAgent }, query);
  switch (result.status) {
    case 'ok': {
      const zipCode = pickZipCode(result.data.contents ?? [], query);
      if (!zipCode) {
        return NextResponse.json(
          { status: 'not_found', message: NOT_FOUND_MESSAGE },
          { status: 404 }
        );
      }
      return NextResponse.json({ status: 'ok', data: { zipCode } });
    }
    case 'unauthorized':
      return unauthorizedResponse();
    case 'error':
      return NextResponse.json(
        { status: 'error', message: result.message },
        { status: result.httpStatus && result.httpStatus < 500 ? 400 : 502 }
      );
  }
}

'use client';

import { useEffect, useRef, useState } from 'react';
import type { AddressSearchItem, SelectedAddress } from '@/src/models/PointEvent';
import styles from '../point.module.css';

type SearchResponse =
  | {
      status: 'ok';
      data: { contents: AddressSearchItem[]; nextCursor: string | null; hasMore: boolean };
    }
  | { status: 'unauthorized' }
  | { status: 'error'; code?: string; message?: string };

type ZipCodeResponse =
  | { status: 'ok'; data: { zipCode: string } }
  | { status: 'unauthorized' }
  | { status: 'not_found' | 'error'; message?: string };

type Phase = 'idle' | 'loading' | 'loadingMore' | 'done' | 'error';

const MAX_QUERY_LENGTH = 80;

/**
 * 주소 검색 (서버 GET /v1/addresses/search-by-keyword).
 * - 입력할 때마다 부르지 않고 검색 버튼·엔터로만 부른다 (유저당 1초 10회 제한).
 * - 다음 페이지 여부는 hasMore 로만 판단한다 (한 페이지가 size 보다 적거나 비어 있어도 hasMore 일 수 있다).
 * - 검색어를 바꾸면 커서를 버리고 첫 페이지부터. invalid_cursor 면 message 없이 첫 페이지부터 다시.
 * - 결과를 고르면 그 주소로 우편번호를 조회(GET /v1/addresses/search)해 함께 넘긴다.
 *   우편번호를 못 찾으면 넘기지 않고 다른 결과를 고르도록 안내한다 (수령 정보에 우편번호 필수).
 */
export default function AddressSearchLayer({
  onSelect,
  onClose,
}: {
  onSelect: (result: SelectedAddress) => void;
  onClose: () => void;
}) {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AddressSearchItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  /** 우편번호를 조회 중인 결과의 index */
  const [resolving, setResolving] = useState<number | null>(null);
  /** 우편번호 조회 실패 안내. 목록 아래로 밀려 안 보이지 않게 탭한 결과 바로 밑에 띄운다 */
  const [zipError, setZipError] = useState<{ index: number; message: string } | null>(null);
  const requestId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const select = async (result: AddressSearchItem, index: number) => {
    if (resolving !== null) return;
    setResolving(index);
    setZipError(null);
    try {
      const params = new URLSearchParams({ query: result.address });
      const response = await fetch(`/api/events/point/addresses/zip-code?${params}`, {
        credentials: 'same-origin',
      });
      const body = (await response.json()) as ZipCodeResponse;
      if (body.status === 'ok') {
        onSelect({ ...result, zipCode: body.data.zipCode });
        return;
      }
      setZipError({
        index,
        message:
          body.status === 'unauthorized'
            ? '로그인이 만료됐어요. 앱에서 이 페이지를 다시 열어 주세요.'
            : body.message ?? '우편번호를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    } catch {
      setZipError({ index, message: '인터넷 연결을 확인하고 다시 시도해 주세요.' });
    }
    setResolving(null);
  };

  const load = async (keyword: string, cursor: string | null, retried = false): Promise<void> => {
    const id = ++requestId.current;
    setPhase(cursor ? 'loadingMore' : 'loading');
    setError(null);
    try {
      const params = new URLSearchParams({ query: keyword });
      if (cursor) params.set('cursor', cursor);
      const response = await fetch(`/api/events/point/addresses?${params}`, {
        credentials: 'same-origin',
      });
      const body = (await response.json()) as SearchResponse;
      if (id !== requestId.current) return;

      if (body.status === 'ok') {
        setResults((prev) => (cursor ? [...prev, ...body.data.contents] : body.data.contents));
        if (!cursor) bodyRef.current?.scrollTo({ top: 0 });
        setNextCursor(body.data.nextCursor);
        setHasMore(body.data.hasMore);
        setPhase('done');
        return;
      }
      if (body.status === 'error' && body.code === 'invalid_cursor' && !retried) {
        // 커서가 무효해졌다 → 안내 없이 같은 검색어로 첫 페이지부터 다시
        return load(keyword, null, true);
      }
      setError(
        body.status === 'unauthorized'
          ? '로그인이 만료됐어요. 앱에서 이 페이지를 다시 열어 주세요.'
          : body.message ?? '주소를 검색하지 못했어요. 잠시 후 다시 시도해 주세요.'
      );
    } catch {
      if (id !== requestId.current) return;
      setError('인터넷 연결을 확인하고 다시 시도해 주세요.');
    }
    setPhase('error');
  };

  const search = () => {
    const keyword = input.trim();
    if (!keyword || phase === 'loading' || resolving !== null) return;
    setQuery(keyword);
    setZipError(null);
    setResults([]);
    setNextCursor(null);
    setHasMore(false);
    void load(keyword, null);
  };

  const loadMore = () => {
    if (!hasMore || !nextCursor || phase === 'loadingMore') return;
    void load(query, nextCursor);
  };

  const busy = phase === 'loading' || phase === 'loadingMore';
  const empty = phase === 'done' && results.length === 0 && !hasMore;

  return (
    <div className={styles.addressLayer} role="dialog" aria-modal="true" aria-label="주소 검색">
      <div className={styles.addressHeader}>
        주소 검색
        <button type="button" className={styles.addressClose} onClick={onClose}>
          닫기
        </button>
      </div>

      <form
        className={styles.addressSearchBar}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          enterKeyHint="search"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="건물명, 장소, 도로명으로 검색"
          aria-label="주소 검색어"
          maxLength={MAX_QUERY_LENGTH}
        />
        <button
          type="submit"
          className={styles.searchButton}
          disabled={!input.trim() || phase === 'loading'}
        >
          검색
        </button>
      </form>

      <div ref={bodyRef} className={styles.addressBody} aria-live="polite">
        {phase === 'idle' && (
          <p className={styles.addressHint}>
            예) 판교역로 166, 분당 주공아파트, 강남역
          </p>
        )}
        {phase === 'loading' && <p className={styles.addressHint}>검색하는 중…</p>}
        {empty && (
          <p className={styles.addressHint}>
            검색 결과가 없어요.
            <br />
            건물명이나 도로명을 다시 확인해 주세요.
          </p>
        )}

        {results.length > 0 && (
          <ul className={styles.addressList}>
            {results.map((result, index) => (
              <li key={`${result.placeName}-${result.address}-${index}`}>
                <button
                  type="button"
                  className={styles.addressItem}
                  onClick={() => void select(result, index)}
                  disabled={resolving !== null}
                  aria-busy={resolving === index}
                >
                  <span className={styles.addressPlace}>
                    {result.placeName}
                    {resolving === index && ' · 우편번호 확인 중…'}
                  </span>
                  <span className={styles.addressRoad}>{result.address}</span>
                  {result.jibunAddress && (
                    <span className={styles.addressJibun}>지번 {result.jibunAddress}</span>
                  )}
                </button>
                {zipError?.index === index && (
                  <p className={`${styles.formError} ${styles.addressItemError}`} role="alert">
                    {zipError.message}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}

        {error && (
          <p className={`${styles.formError} ${styles.addressError}`} role="alert">
            {error}
          </p>
        )}

        {hasMore && phase !== 'loading' && (
          <button
            type="button"
            className={`${styles.moreButton} ${styles.addressMore}`}
            onClick={loadMore}
            disabled={busy}
          >
            {phase === 'loadingMore' ? '불러오는 중…' : '결과 더 보기'}
          </button>
        )}
        {phase === 'done' && !hasMore && results.length > 0 && (
          <p className={styles.addressHint}>찾는 주소가 없으면 더 자세히 검색해 주세요.</p>
        )}
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { POINT_EVENT_MY_PATH, POINT_EVENT_SCHEDULE } from '@/src/config/PointEvent';
import { formatDday, isPast } from '@/src/utils/pointEvent';
import styles from '../point.module.css';

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 1000);
  return () => window.clearInterval(timer);
}

function getDday(endAt: string) {
  const { startAt } = POINT_EVENT_SCHEDULE;
  const now = new Date();
  return startAt && !isPast(startAt, now)
    ? `오픈 ${formatDday(startAt, now)}`
    : formatDday(endAt, now);
}

export function EventDday({ endAt }: { endAt: string }) {
  const label = useSyncExternalStore(subscribe, () => getDday(endAt), () => null);
  return label && <span className={`${styles.badge} ${styles.badgeDark}`}>{label}</span>;
}

function getCurrentStep() {
  const { endAt, announceAt, shippingFrom } = POINT_EVENT_SCHEDULE;
  const now = new Date();
  if (isPast(shippingFrom, now)) return 3;
  if (isPast(announceAt, now)) return 2;
  if (isPast(endAt, now)) return 1;
  return 0;
}

export function EventTimeline({ items }: { items: { title: string; description: string }[] }) {
  const currentStep = useSyncExternalStore(subscribe, getCurrentStep, () => null);

  return (
    <ol className={styles.timeline}>
      {items.map((item, index) => (
        <li
          key={item.title}
          className={styles.timelineItem}
          aria-current={index === currentStep ? 'step' : undefined}
        >
          <span className={styles.timelineRail} aria-hidden>
            <span className={
              index === currentStep ? `${styles.timelineDot} ${styles.timelineDotCurrent}` : styles.timelineDot
            } />
            {index < items.length - 1 && <span className={styles.timelineLine} />}
          </span>
          <span className={styles.timelineText}>
            <span className={styles.timelineTitle}>{item.title}</span>
            <span className={styles.timelineDescription}>{item.description}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function isAnnounced() {
  return isPast(POINT_EVENT_SCHEDULE.announceAt);
}

/** 응모 이력 여부. 'unknown' 은 비로그인·조회 실패라 확인할 수 없는 경우 */
type EntryState = 'loading' | 'entered' | 'notEntered' | 'unknown';

function useEntryState(enabled: boolean): EntryState {
  const [state, setState] = useState<EntryState>('loading');

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    async function loadEntryState() {
      try {
        const response = await fetch('/api/events/point/entries', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) {
          setState('unknown');
          return;
        }
        const { data }: { data: { entered: boolean } } = await response.json();
        setState(data.entered ? 'entered' : 'notEntered');
      } catch {
        if (!controller.signal.aborted) setState('unknown');
      }
    }

    void loadEntryState();
    return () => controller.abort();
  }, [enabled]);

  return state;
}

/**
 * 내 포인트 페이지로 가는 하단 CTA. 당첨 발표 이후엔 그 페이지가 당첨 결과를 보여준다.
 * - 응모 이력 있음 → '당첨 확인하기'
 * - 응모 이력 없음 → 버튼 비활성화 + '응모 내역이 없어요'
 * - 확인 불가(비로그인·조회 실패) → '당첨 확인하기' (이동한 페이지가 앱 열기/에러를 안내)
 * - 확인 중 → 기존 문구
 * 첫 렌더는 서버가 계산한 값(initialAnnounced)을 쓰고, 이후 브라우저 시각으로 맞춘다 (캐시된 페이지 대비).
 */
export function MyPointCta({
  initialAnnounced,
  beforeLabel,
}: {
  initialAnnounced: boolean;
  beforeLabel: string;
}) {
  const announced = useSyncExternalStore(subscribe, isAnnounced, () => initialAnnounced);
  const entryState = useEntryState(announced);

  if (announced && entryState === 'notEntered') {
    return (
      <button type="button" className={styles.cta} disabled>
        응모 내역이 없어요
      </button>
    );
  }

  const showResult = announced && (entryState === 'entered' || entryState === 'unknown');
  return (
    <Link className={styles.cta} href={POINT_EVENT_MY_PATH}>
      {showResult ? '당첨 확인하기' : beforeLabel}
    </Link>
  );
}

function isEnded() {
  return isPast(POINT_EVENT_SCHEDULE.endAt);
}

/**
 * 이벤트 참여 기간(endAt)이 끝나면 children 을 숨긴다.
 * 첫 렌더는 서버가 계산한 값(initialEnded)을 쓰고, 이후 브라우저 시각으로 맞춘다 (캐시된 페이지 대비).
 */
export function UntilEventEnd({
  initialEnded,
  children,
}: {
  initialEnded: boolean;
  children: ReactNode;
}) {
  const ended = useSyncExternalStore(subscribe, isEnded, () => initialEnded);
  return ended ? null : children;
}

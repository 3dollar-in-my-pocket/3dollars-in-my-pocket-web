'use client';

import { type ReactNode, useSyncExternalStore } from 'react';
import { POINT_EVENT_SCHEDULE } from '@/src/config/PointEvent';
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

/**
 * 내 포인트 페이지로 가는 하단 CTA. 당첨 발표 이후엔 그 페이지가 당첨 결과를 보여주므로 문구를 바꾼다.
 * 첫 렌더는 서버가 계산한 값(initialAnnounced)을 쓰고, 이후 브라우저 시각으로 맞춘다 (캐시된 페이지 대비).
 */
export function MyPointCtaLabel({
  initialAnnounced,
  beforeLabel,
}: {
  initialAnnounced: boolean;
  beforeLabel: string;
}) {
  const announced = useSyncExternalStore(subscribe, isAnnounced, () => initialAnnounced);
  return announced ? '당첨 여부 보기' : beforeLabel;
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

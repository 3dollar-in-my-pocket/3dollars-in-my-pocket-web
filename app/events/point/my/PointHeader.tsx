import Link from 'next/link';
import { POINT_EVENT_PATH } from '@/src/config/PointEvent';
import styles from '../point.module.css';

export default function PointHeader() {
  return (
    <header className={styles.header}>
      <h1 className={styles.headerTitle}>포인트 이벤트</h1>
      <Link className={styles.headerLink} href={POINT_EVENT_PATH}>
        이벤트 안내
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/events/point/icons/chevron-right.svg" width={16} height={16} alt="" />
      </Link>
    </header>
  );
}

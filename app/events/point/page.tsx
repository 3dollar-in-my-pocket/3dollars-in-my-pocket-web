import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { POINT_EVENT_MY_PATH, POINT_EVENT_SCHEDULE } from '@/src/config/PointEvent';
import { findGoodsForRaffle, goodsPath } from '@/src/config/PointEventGoods';
import type { Raffle } from '@/src/models/PointEvent';
import { fetchRaffles } from '@/src/server/pointEvent';
import {
  formatPoint,
  formatShortDate,
  isPast,
  sharedRaffleCost,
} from '@/src/utils/pointEvent';
import EarnSection from './_components/EarnSection';
import { EventDday, EventTimeline, MyPointCtaLabel, UntilEventEnd } from './_components/EventTiming';
import SectionHeader from './_components/SectionHeader';
import styles from './point.module.css';

export const revalidate = 300;

export const metadata: Metadata = {
  title: '붕어빵 활동하고 붕어빵 굿즈 받자!',
  description:
    '앱에서 활동을 할 때마다 포인트가 쌓여요. 모은 포인트로 붕어빵 굿즈에 응모해 보세요.',
  robots: { index: false, follow: false },
};

const NOTICES = [
  '활동별 적립 기준과 하루 적립 횟수는 위 적립 표를 따라요.',
  '가게와 관계없는 사진이나 허위 리뷰는 확인 후 포인트를 회수해요.',
  '이벤트 포인트는 이벤트가 끝나면 초기화돼요.',
  '응모에 쓴 포인트는 돌려받을 수 없어요.',
  '받으실 정보는 경품 배송에만 쓰고, 배송이 끝나면 바로 파기해요.',
  '부정한 방법으로 참여하면 당첨이 취소될 수 있어요.',
];

function PrizeSection({ raffles }: { raffles: Raffle[] | null }) {
  if (raffles?.length === 0) return null;
  return (
    <section className={styles.section}>
      <SectionHeader kicker="경품" title="붕어빵 킹 경품" />
      {raffles === null ? (
        <p className={styles.prizeFallback}>
          경품 정보를 불러오지 못했어요. 잠시 후 다시 확인해 주세요.
        </p>
      ) : (
        <div className={styles.prizeGrid}>
          {raffles.map((raffle) => {
            const goods = findGoodsForRaffle(raffle);
            const card = (
              <>
                <div className={styles.prizeImage}>
                  {raffle.image && (
                    <Image
                      src={raffle.image.imageUrl}
                      alt={raffle.title}
                      fill
                      sizes="(max-width: 480px) 40vw, 180px"
                      unoptimized
                    />
                  )}
                </div>
                <div className={styles.prizeText}>
                  <h3 className={styles.prizeName}>{raffle.title}</h3>
                  {raffle.description && (
                    <p className={styles.prizeDescription}>{raffle.description}</p>
                  )}
                  {raffle.winnerCount !== null && (
                    <span className={styles.pill}>추첨 {raffle.winnerCount}명</span>
                  )}
                  {goods && <span className={styles.prizeMore}>자세히 보기</span>}
                </div>
              </>
            );
            return goods ? (
              <Link
                key={raffle.raffleId}
                href={goodsPath(goods.slug)}
                className={`${styles.prizeCard} ${styles.prizeCardLink}`}
              >
                {card}
              </Link>
            ) : (
              <article key={raffle.raffleId} className={styles.prizeCard}>
                {card}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

const ENTRY_STEP_SUFFIX = '여러 번 응모할수록 당첨 확률이 올라가요.';

export default async function PointEventPage() {
  const result = await fetchRaffles({ userAgent: null }, revalidate);
  const raffles = result.status === 'ok' ? result.data.contents : null;
  const entryCost = sharedRaffleCost(raffles);
  const { startAt, endAt, announceAt, claimDeadline, shippingFrom } = POINT_EVENT_SCHEDULE;
  const period =
    startAt && endAt ? `${formatShortDate(startAt)} ~ ${formatShortDate(endAt)}` : '추후 안내';
  const announce = formatShortDate(announceAt);

  const timeline = [
    { title: '포인트 적립 · 응모', description: period },
    {
      title: '당첨 발표',
      description: `${announceAt ? announce : '이벤트 종료 후'} · 완료 페이지와 푸시 알림으로`,
    },
    {
      title: '받으실 정보 입력',
      description: claimDeadline
        ? `${formatShortDate(claimDeadline)}까지 · 당첨자만`
        : '추후 안내 · 당첨자만',
    },
    {
      title: '굿즈 배송',
      description: shippingFrom ? `${formatShortDate(shippingFrom)}부터 순차 발송` : '추후 안내',
    },
  ];

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <section className={styles.hero}>
          <div className={styles.badgeRow}>
            <span className={styles.badge}>가슴속 3천원 겨울 이벤트</span>
            {endAt && <EventDday endAt={endAt} />}
          </div>
          <div className={styles.heroText}>
            <h1 className={styles.heroTitle}>
              붕어빵 활동하고
              <br />
              <span className={styles.pinkText}>붕어빵 굿즈</span> 받자!
            </h1>
            <p className={styles.heroDescription}>
              앱에서 활동을 할 때마다 포인트가 쌓여요.
              <br />
              모은 포인트로 굿즈에 응모해 보세요.
            </p>
          </div>
          <div className={styles.heroVisual}>
            <Image
              src="/events/point/hero.png"
              alt="붕어빵 키링이 달린 하트 마스코트"
              width={219}
              height={256}
              className={styles.heroImage}
              priority
            />
            <span className={`${styles.coin} ${styles.coinLarge}`} aria-hidden>
              P
            </span>
            <span className={`${styles.coin} ${styles.coinMedium}`} aria-hidden>
              P
            </span>
            <span className={`${styles.coin} ${styles.coinSmall}`} aria-hidden />
          </div>
          <div className={styles.infoCard}>
            <div className={styles.infoRow}>
              <span>이벤트 기간</span>
              <span>{period}</span>
            </div>
            <div className={styles.infoRow}>
              <span>당첨 발표</span>
              <span>{announceAt ? announce : '이벤트 종료 후'}</span>
            </div>
          </div>
        </section>

        <PrizeSection raffles={raffles} />

        <section className={`${styles.section} ${styles.sectionGray}`}>
          <SectionHeader kicker="참여 방법" title="세 단계면 끝나요" />
          <ol className={styles.steps}>
            {[
              {
                title: '앱에서 활동하고 포인트 모으기',
                description: '활동에 참여하면 포인트가 바로 쌓여요.',
              },
              {
                title: '모은 포인트로 응모하기',
                description: entryCost === null
                  ? ENTRY_STEP_SUFFIX
                  : `응모 1회에 ${formatPoint(entryCost)}를 써요. ${ENTRY_STEP_SUFFIX}`,
              },
              {
                title: '당첨 발표 확인하기',
                description: `당첨 발표는 ${announceAt ? `${announce}에` : '이벤트 종료 후'} 완료 페이지와 푸시 알림으로 알려드려요.`,
              },
            ].map((item, index) => (
              <li key={item.title} className={styles.stepCard}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <span className={styles.stepText}>
                  <span className={styles.stepTitle}>{item.title}</span>
                  <span className={styles.stepDescription}>{item.description}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <UntilEventEnd initialEnded={isPast(endAt)}>
          <section id="earn" className={styles.section}>
            <SectionHeader kicker="포인트 모으는 법" title="활동하면 바로 적립돼요" />
            <EarnSection />
          </section>
        </UntilEventEnd>

        <section className={`${styles.section} ${styles.sectionGray}`}>
          <SectionHeader kicker="일정" title="이렇게 진행돼요" />
          <EventTimeline items={timeline} />
        </section>

        <section className={styles.notice}>
          <h2 className={styles.noticeTitle}>유의사항</h2>
          <ul className={styles.noticeList}>
            {NOTICES.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </section>
      </div>

      <div className={styles.bottomCta}>
        <div className={styles.bottomCtaInner}>
          <Link className={styles.cta} href={POINT_EVENT_MY_PATH}>
            <MyPointCtaLabel initialAnnounced={isPast(announceAt)} beforeLabel="내 포인트 보러가기" />
          </Link>
        </div>
      </div>
    </main>
  );
}

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { POINT_EVENT_MY_PATH, POINT_EVENT_PATH, POINT_EVENT_SCHEDULE } from '@/src/config/PointEvent';
import { findGoodsBySlug, findRaffleForGoods } from '@/src/config/PointEventGoods';
import type { Raffle } from '@/src/models/PointEvent';
import { readPageAuth } from '@/src/server/authorizedApi';
import { fetchRaffles } from '@/src/server/pointEvent';
import { formatPoint, isPast, raffleCost } from '@/src/utils/pointEvent';
import { MyPointCtaLabel } from '../../_components/EventTiming';
import styles from '../../point.module.css';
import goodsStyles from './goods.module.css';

export const dynamic = 'force-dynamic';

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const goods = findGoodsBySlug((await params).slug);
  return {
    title: goods ? goods.name : '굿즈 소개',
    description: goods?.tagline,
    robots: { index: false, follow: false },
  };
}

async function loadRaffles(userAgent: string | null): Promise<Raffle[] | null> {
  const result = await fetchRaffles({ userAgent });
  return result.status === 'ok' ? result.data.contents : null;
}

export default async function GoodsDetailPage({ params }: { params: Promise<Params> }) {
  const goods = findGoodsBySlug((await params).slug);
  if (!goods) notFound();

  const { userAgent } = await readPageAuth();
  const raffle = findRaffleForGoods(goods, await loadRaffles(userAgent));
  const cost = raffle ? raffleCost(raffle) : null;
  const heroImage = goods.images[0] ?? (raffle?.image ? { src: raffle.image.imageUrl, alt: goods.name } : null);
  const gallery = goods.images.slice(1);
  const pills = [
    raffle?.winnerCount != null && `추첨 ${raffle.winnerCount}명`,
    cost !== null && `응모 1회 ${formatPoint(cost)}`,
  ].filter((pill): pill is string => Boolean(pill));

  return (
    <main className={styles.page}>
      <div className={`${styles.content} ${styles.withBottomCta}`}>
        <header className={styles.header}>
          <h1 className={styles.headerTitle}>굿즈 소개</h1>
          <Link className={styles.headerLink} href={POINT_EVENT_PATH}>
            이벤트 안내
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/events/point/icons/chevron-right.svg" width={16} height={16} alt="" />
          </Link>
        </header>

        <div className={goodsStyles.heroImage}>
          {heroImage ? (
            <Image
              src={heroImage.src}
              alt={heroImage.alt}
              fill
              sizes="(max-width: 480px) 100vw, 480px"
              priority
              unoptimized={heroImage.src.startsWith('http')}
            />
          ) : null}
        </div>

        <section className={goodsStyles.summary}>
          {goods.badge && <span className={goodsStyles.badge}>{goods.badge}</span>}
          <h2 className={goodsStyles.name}>{goods.name}</h2>
          <p className={goodsStyles.tagline}>{goods.tagline}</p>
          {pills.length > 0 && (
            <div className={goodsStyles.pills}>
              {pills.map((pill) => (
                <span key={pill} className={styles.pill}>
                  {pill}
                </span>
              ))}
            </div>
          )}
          <p className={goodsStyles.intro}>{goods.intro}</p>
        </section>

        <section className={`${styles.section} ${styles.sectionGray}`}>
          <ul className={goodsStyles.features}>
            {goods.features.map((feature, index) => (
              <li key={feature.title} className={goodsStyles.feature}>
                <span className={goodsStyles.featureNumber}>{index + 1}</span>
                <span className={goodsStyles.featureText}>
                  <span className={goodsStyles.featureTitle}>{feature.title}</span>
                  <span className={goodsStyles.featureDescription}>{feature.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {gallery.length > 0 && (
          <section className={goodsStyles.gallery} aria-label={`${goods.name} 사진`}>
            {gallery.map((image) => (
              <div key={image.src} className={goodsStyles.galleryItem}>
                <Image src={image.src} alt={image.alt} fill sizes="(max-width: 480px) 70vw, 320px" />
              </div>
            ))}
          </section>
        )}

        <section className={goodsStyles.specSection}>
          <h2 className={goodsStyles.blockTitle}>상품 정보</h2>
          <dl className={goodsStyles.specs}>
            {goods.specs.map((spec) => (
              <div key={spec.label} className={goodsStyles.specRow}>
                <dt>{spec.label}</dt>
                <dd>{spec.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {goods.notes.length > 0 && (
          <section className={goodsStyles.noteSection}>
            <h2 className={goodsStyles.blockTitle}>알아 두세요</h2>
            <ul className={styles.noticeList}>
              {goods.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className={styles.bottomCta}>
        <div className={styles.bottomCtaInner}>
          <Link className={styles.cta} href={POINT_EVENT_MY_PATH}>
            <MyPointCtaLabel
              initialAnnounced={isPast(POINT_EVENT_SCHEDULE.announceAt)}
              beforeLabel="포인트 모아 응모하기"
            />
          </Link>
        </div>
      </div>
    </main>
  );
}

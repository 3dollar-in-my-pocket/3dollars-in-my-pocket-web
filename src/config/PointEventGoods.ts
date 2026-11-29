import type { Raffle } from '@/src/models/PointEvent';

export type GoodsFeature = { title: string; description: string };

export type GoodsSpec = { label: string; value: string };

export type GoodsImage = { src: string; alt: string };

export type Goods = {
  slug: string;
  titleKeyword: string;
  name: string;
  badge: string | null;
  tagline: string;
  intro: string;
  images: GoodsImage[];
  photoPending: boolean;
  features: GoodsFeature[];
  specs: GoodsSpec[];
  notes: string[];
};

export const POINT_EVENT_GOODS: Goods[] = [
  {
    slug: 'keyring',
    titleKeyword: '키링',
    name: '태그미 붕어빵 키링',
    badge: '노플라스틱선데이 × 가슴속 3천원',
    tagline: '폰에 대면 내 주변 붕어빵 지도가 열리는 NFC 키링',
    intro:
      '언제 어디서든 붕어빵이 먹고 싶을 때, 키링을 스마트폰에 톡 대 보세요. 가슴속 3천원 앱이 열리고 내 주변 붕어빵 가게를 바로 찾을 수 있어요.',
    images: [
      { src: '/events/point/goods/keyring-1.jpg', alt: '고리가 달린 노란 붕어빵 모양 키링' },
      { src: '/events/point/goods/keyring-2.jpg', alt: '스마트폰에 달아 둔 붕어빵 키링' },
      { src: '/events/point/goods/keyring-3.jpg', alt: '장갑 낀 손에 들린 붕어빵 키링' },
      { src: '/events/point/goods/keyring-4.jpg', alt: '패키지와 함께 놓인 붕어빵 키링' },
      { src: '/events/point/goods/keyring-5.jpg', alt: '쟁반 위에 놓인 붕어빵 키링 여러 개' },
      { src: '/events/point/goods/keyring-6.jpg', alt: '붕어빵 틀 위에 놓인 키링 두 개' },
    ],
    photoPending: false,
    features: [
      {
        title: '태그 한 번이면 붕어빵 지도',
        description:
          '키링 안에 NFC 칩이 들어 있어요. 스마트폰에 대면 가슴속 3천원 앱으로 바로 연결돼요.',
      },
      {
        title: '재활용 플라스틱으로 구운 붕어빵',
        description:
          '버려진 플라스틱을 녹여 붕어빵 틀 같은 금형에 부어 만들었어요. 노릇한 색은 UV 인쇄로 입혔어요.',
      },
      {
        title: '따뜻한 겨울나기에 보탬',
        description: '키링 판매 수익의 1%는 NGO 굿피플을 통해 따뜻한 겨울나기에 기부돼요.',
      },
    ],
    specs: [
      { label: '크기', value: '45 × 70mm' },
      { label: '소재', value: '재활용 플라스틱' },
      { label: '기능', value: 'NFC 태그로 가슴속 3천원 앱 열기' },
      { label: '만든 곳', value: '노플라스틱선데이' },
    ],
    notes: [
      '안드로이드는 설정에서 NFC를 켜야 태그돼요.',
      '재활용 소재라 색과 마블링 무늬가 하나하나 달라요.',
      '재활용 공정에서 생긴 작은 티끌이나 틈은 불량이 아니에요.',
      '인쇄된 면은 오래 쓰면 마찰로 조금씩 벗겨질 수 있어요.',
    ],
  },
  {
    slug: 'hotpack',
    titleKeyword: '핫팩',
    name: '붕어빵 핫팩',
    badge: null,
    tagline: '전자레인지에 데워 몇 번이고 다시 쓰는 진짜 팥 핫팩',
    intro:
      '진짜 붕어빵처럼 속이 팥으로 꽉 찬 핫팩이에요. 전자레인지에 데우면 손이 금방 따뜻해지고, 식으면 다시 데워서 계속 쓸 수 있어요.',
    images: [],
    photoPending: true,
    features: [
      {
        title: '전자레인지 1~2분이면 따끈',
        description: '전자레인지에 1~2분 돌리면 따뜻해져요. 식으면 다시 데워서 몇 번이고 쓸 수 있어요.',
      },
      {
        title: '속에 진짜 팥이 들어 있어요',
        description: '안에 실제 팥을 채운 유기농 핫팩이에요. 진짜 붕어빵처럼 팥이 꽉 찼어요.',
      },
    ],
    specs: [
      { label: '데우는 법', value: '전자레인지 1~2분' },
      { label: '속 재료', value: '팥' },
      { label: '재사용', value: '데워서 계속 쓸 수 있어요' },
    ],
    notes: [],
  },
];

export function goodsPath(slug: string): string {
  return `/events/point/goods/${slug}`;
}

export function findGoodsBySlug(slug: string): Goods | null {
  return POINT_EVENT_GOODS.find((goods) => goods.slug === slug) ?? null;
}

export function findGoodsForRaffle(raffle: Pick<Raffle, 'title'>): Goods | null {
  return POINT_EVENT_GOODS.find((goods) => raffle.title.includes(goods.titleKeyword)) ?? null;
}

export function findRaffleForGoods(goods: Goods, raffles: Raffle[] | null): Raffle | null {
  return raffles?.find((raffle) => raffle.title.includes(goods.titleKeyword)) ?? null;
}

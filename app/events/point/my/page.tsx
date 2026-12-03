import type { Metadata } from 'next';
import MyPointClient from './MyPointClient';
import MyPointLoading from './loading';

export const metadata: Metadata = {
  title: '내 포인트',
  robots: { index: false, follow: false },
};

export default function MyPointPage() {
  return (
    <MyPointClient>
      <MyPointLoading />
    </MyPointClient>
  );
}

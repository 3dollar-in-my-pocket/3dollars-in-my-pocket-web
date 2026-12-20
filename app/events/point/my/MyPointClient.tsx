'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { POINT_EVENT_MY_PATH, POINT_EVENT_SCHEDULE } from '@/src/config/PointEvent';
import type { MyPointDashboard } from '@/src/models/PointEvent';
import { ErrorScreen, LoserScreen, NotEnteredScreen, OpenInAppScreen } from '../_components/StateScreens';
import PointDashboard from './PointDashboard';
import WinnerForm from './WinnerForm';

type State = MyPointDashboard | { view: 'loading' | 'error' } | { view: 'unauthorized'; pageUrl: string };

export default function MyPointClient({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ view: 'loading' });

  const showOpenInApp = useCallback(() => {
    setState({
      view: 'unauthorized',
      pageUrl: new URL(POINT_EVENT_MY_PATH, window.location.origin).href,
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const response = await fetch('/api/events/point/dashboard', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          showOpenInApp();
        } else if (response.ok) {
          const { data }: { data: MyPointDashboard } = await response.json();
          if (!controller.signal.aborted) setState(data);
        } else {
          setState({ view: 'error' });
        }
      } catch {
        if (!controller.signal.aborted) setState({ view: 'error' });
      }
    }

    void loadDashboard();
    return () => controller.abort();
  }, [showOpenInApp]);

  switch (state.view) {
    case 'loading':
      return children;
    case 'unauthorized':
      return <OpenInAppScreen pageUrl={state.pageUrl} />;
    case 'error':
      return <ErrorScreen />;
    case 'points':
      return <PointDashboard initialStatus={state} onSessionExpired={showOpenInApp} />;
    case 'winner':
      return (
        <WinnerForm
          prizes={state.prizes}
          status={state.status}
          claimDeadline={POINT_EVENT_SCHEDULE.claimDeadline}
        />
      );
    case 'loser':
      return <LoserScreen raffles={state.raffles} totalEarned={state.totalEarned} />;
    case 'notEntered':
      return <NotEnteredScreen totalEarned={state.totalEarned} />;
  }
}

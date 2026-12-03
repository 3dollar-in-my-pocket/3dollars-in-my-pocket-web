'use client';

import { useEffect, useState } from 'react';
import type { MissionGroupMissions } from '@/src/models/PointEvent';
import EarnTable from './EarnTable';
import Skeleton from './Skeleton';

type MissionState =
  | { status: 'loading' | 'no-token' | 'error' }
  | { status: 'ok'; data: MissionGroupMissions };

export default function EarnSection() {
  const [state, setState] = useState<MissionState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    async function loadMissions() {
      try {
        const response = await fetch('/api/events/point/missions', {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (response.status === 401) {
          setState({ status: 'no-token' });
        } else if (response.ok) {
          const { data }: { data: MissionGroupMissions } = await response.json();
          setState({ status: 'ok', data });
        } else {
          setState({ status: 'error' });
        }
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error' });
      }
    }

    void loadMissions();
    return () => controller.abort();
  }, []);

  if (state.status === 'loading') {
    return <div aria-busy="true"><Skeleton height={280} radius={20} /></div>;
  }

  return (
    <EarnTable
      missions={state.status === 'ok' ? state.data.missions : null}
      unavailable={state.status === 'error' ? 'error' : 'no-token'}
    />
  );
}

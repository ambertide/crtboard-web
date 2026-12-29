import type { DataChangeEvent } from './DashboardData';

export type EventStreamHandler = {
  run: (onEventArrive: (e: DataChangeEvent) => void) => Promise<void>
  abort: () => void
};

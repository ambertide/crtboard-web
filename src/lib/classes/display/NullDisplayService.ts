import type { DataChangeEvent } from '../api/DashboardData';
import { DisplayService } from './DisplayService';

export class NullDisplayService extends DisplayService {
  startSampling(_ms: number) {}
  stopSampling() {}
  registerOnSampleArrive(_callback: (sample: Uint8ClampedArray) => void) {};
  switchScreen(_screen: string) {};
  onDataChange(_changeEvent: DataChangeEvent): void {}
}

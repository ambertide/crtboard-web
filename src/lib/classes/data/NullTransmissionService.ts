import type { ScreenContext } from './ScreenContext';
import { TransmissionService } from './TransmissionService';

export class NullTransmissionService extends TransmissionService {
  initialise(): Promise<void> {
    return new Promise(f => f);
  }

  transmit(_: Uint8ClampedArray, __: 'DEBUG' | 'QUERY' | 'DRAW'): void {
    return;
  }

  get connected(): boolean {
    return false;
  }

  get wasConnectedOnce(): boolean {
    return false;
  }

  registerOnConnectionChange(_: (service: TransmissionService) => void): void {
    return;
  }

  get screenContext(): ScreenContext {
    return { height: 0, signal: 'PAL', width: 0 };
  }
}

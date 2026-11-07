import type { DataChangeEvent } from '../api/DashboardData';

export abstract class DisplayService {
  /** Start sampling the registered sampling source. */
  abstract startSampling(ms: number): void;
  /** Stop sampling the registered sampling source. */
  abstract stopSampling(): void;
  /**
   * Register a callback to be ran when a sample is generated.
   * @param callback Callback to run with the sample.
   */
  abstract registerOnSampleArrive(callback: (sample: Uint8ClampedArray) => void): void;

  /**
   * Switch to displayed screen to a new screen
  */
  abstract switchScreen(screen: string): void;

  /**
   * Can be passed as to process change events
   *
   * @param changeEvent Change event to process
   */
  abstract onDataChange(changeEvent: DataChangeEvent): void;
}

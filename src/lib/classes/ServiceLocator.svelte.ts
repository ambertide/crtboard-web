import { SerialTransmissionService } from './data/SerialTranmissionService';
import type { TransmissionService } from './data/TransmissionService';
import { CanvasDisplayService } from './display/CanvasDisplayService';
import type { DisplayService } from './display/DisplayService';
import type { APIService } from './api/APIService';
import { NullAPIService } from './api/NullAPIService';

export class ServiceLocator {
  transmissionState = $state({
    isConnected: false,
    wasConnected: false,
  });

  private readonly transmissionService: TransmissionService;
  private readonly displayService: DisplayService;
  private readonly serverService: APIService;

  constructor(canvas: HTMLCanvasElement) {
    this.serverService = new NullAPIService();
    this.transmissionService = new SerialTransmissionService();
    this.displayService = new CanvasDisplayService(canvas, this.serverService.data, this.transmissionService.screenContext);
    // Register callback to handle rendering of changing data
    this.serverService.registerOnPatchArrive(this.displayService.onDataChange.bind(this.displayService));
    // Register callback to pass the screen samples to RPI4.
    this.displayService.registerOnSampleArrive(s => this.transmissionService.transmit(s, 'DRAW'));
    this.displayService.startSampling(1000 / 25); // ~50Hz
    // Register a connection change handler so that we can keep it reactive.
    this.transmissionService.registerOnConnectionChange((service) => {
      this.transmissionState.isConnected = service.connected;
      this.transmissionState.wasConnected = service.wasConnectedOnce;
    });
  }

  public async startStreaming(): Promise<void> {
    await this.service('transmission').initialise();
  }

  public service(name: 'transmission'): TransmissionService;
  public service(name: 'display'): DisplayService;
  public service(name: 'api'): APIService;
  public service(name: string): DisplayService | TransmissionService | APIService | undefined {
    switch (name) {
      case 'transmission':
        return this.transmissionService;
      case 'display':
        return this.displayService;
      case 'api':
        return this.serverService;
    }
    return undefined;
  };
}

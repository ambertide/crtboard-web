import { SerialTransmissionService } from './data/SerialTranmissionService';
import type { TransmissionService } from './data/TransmissionService';
import { CanvasDisplayService } from './display/CanvasDisplayService';
import { DisplayService } from './display/DisplayService';
import type { APIService } from './api/APIService';
import { NullTransmissionService } from './data/NullTransmissionService';
import { NullDisplayService } from './display/NullDisplayService';
import { ValidatedAPIService } from './api/ValidatedAPIService';
import { NullAPIService } from './api/NullAPIService';

export class ServiceLocator {
  transmissionState = $state({
    isConnected: false,
    wasConnected: false,
  });

  private readonly transmissionService: TransmissionService;
  private readonly displayService: DisplayService;
  private readonly serverService: APIService;
  private static serviceLocator: ServiceLocator;

  constructor(canvas?: HTMLCanvasElement, mockApi?: boolean) {
    if (mockApi) {
      this.serverService = new NullAPIService();
    }
    else {
      this.serverService = new ValidatedAPIService();
    }
    if (canvas) {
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
    else {
      this.transmissionService = new NullTransmissionService();
      this.displayService = new NullDisplayService();
    }
  }

  public async startStreaming(): Promise<void> {
    await this.service('transmission').initialise();
  }

  public service(name: 'server'): APIService;
  public service(name: 'transmission'): TransmissionService;
  public service(name: 'display'): DisplayService;
  public service(name: string): DisplayService | TransmissionService | APIService | undefined {
    switch (name) {
      case 'server':
        return this.serverService;
      case 'transmission':
        return this.transmissionService;
      case 'display':
        return this.displayService;
    }
    return undefined;
  };

  public static init(canvas?: HTMLCanvasElement, mockApi?: boolean): ServiceLocator {
    ServiceLocator.serviceLocator = new ServiceLocator(canvas, mockApi);
    return ServiceLocator.serviceLocator;
  }

  public static locator(): ServiceLocator {
    return this.serviceLocator;
  }
}

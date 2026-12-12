import type { DashboardData } from './DashboardData';

export abstract class APIService {
  protected readonly dashboardData: DashboardData = { events: [] };

  public get data(): DashboardData {
    return this.dashboardData;
  }

  /**
   * Pair with a server given its public key and its
   * hostname.
   *
   * @param host Server's host
   * @param b64EncodedPublicKey Server's base64 encoded public key
   * @returns Whether or not the pair was sucessful
   */
  public abstract pair(host: string, b64EncodedPublicKey: string): Promise<boolean>;

  /**
   * Get a list of paired hosts.
   *
   * @returns list of hosts paired with the client
   */
  public abstract getAvailable(): Promise<string[]>;

  /**
   * Send a possibly signed GET request toa host.
   * @param host Host to send the request
   * @param payload payload to send
   * @return fetch response
   */
  public abstract get(host: string, signature?: CryptoKeyPair): Promise<Response>;
}

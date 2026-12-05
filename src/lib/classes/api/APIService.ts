import type { DashboardData } from './DashboardData';
import { KeyManager } from './KeyManager';

export abstract class APIService {
  protected readonly dashboardData: DashboardData = { events: [] };

  public get data(): DashboardData {
    return this.dashboardData;
  }

  /**
   * Pair the server by binding the 2 pairs of keys
   * @param hostname Server's hostname
   * @param b64EncodedPublicKey
   * @returns
   */
  public async pair(hostname: string, b64EncodedPublicKey: string) {
    const keyManager = new KeyManager();
    const clientKey = await keyManager.createSignKey(hostname);
    await keyManager.importServerKey(hostname, b64EncodedPublicKey);
    const uid = await keyManager.getClientID();
    await fetch(`https://${hostname}/clients/${uid}`, { method: 'POST', body: JSON.stringify({ publicKey: clientKey.toBase64() }) });
    return clientKey;
  }
}

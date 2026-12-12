import type { DashboardData, DataChangeEvent } from './DashboardData';

export abstract class APIService {
  protected readonly dashboardData: DashboardData = { events: [] };
  protected onPatchArrive: (p: DataChangeEvent) => void = p => p;

  public get data(): DashboardData {
    return this.dashboardData;
  }

  /**
   * Issue an update to the underlying dashboard data
   * @param data Data to update
   */
  public update(event: DataChangeEvent) {
    const { type, data } = event;
    switch (type) {
      case 'git/pr_count_change': {
        const { newPrCount, repoName } = data;
        const repo = this.dashboardData.git?.repos.find(({ name }) => name === repoName);
        if (repo) {
          repo.openPRs = newPrCount;
        }
        break;
      }
      case 'git/switch': {
        const { name, branch } = data;
        const repo = this.dashboardData.git?.repos.find(({ name: n }) => n === name);
        if (repo) {
          repo.branch = branch;
        }
        break;
      }
      default:
        break;
    }
    this.onPatchArrive(event);
  };

  /**
   * Register a new callback to execute when a patch arrives
   * with the arrived patch data
   * @param onPatchArrive Callback to execute on patch arrival
   */
  public registerOnPatchArrive(onPatchArrive: typeof this.onPatchArrive) {
    this.onPatchArrive = onPatchArrive;
  }

  /*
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

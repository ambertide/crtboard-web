import type { DashboardData, DataChangeEvent, Repo } from './DashboardData';
import type { EventStreamHandler } from './EventStreamHandler';

export abstract class APIService<ResponseLike extends Response = Response> {
  protected readonly dashboardData: DashboardData = { events: [] };
  protected onPatchArrive: (p: DataChangeEvent) => void = p => p;
  private _selectedServer: string = '';
  private onSelectedServerChangeCallbacks: WeakRef<(newServer: string) => void>[] = [];
  protected previousStreamHandler?: EventStreamHandler;

  public get data(): DashboardData {
    return this.dashboardData;
  }

  /**
   * Issue an update to the underlying dashboard data
   * @param data Data to update
   */
  public update(event: DataChangeEvent) {
    console.log(event);
    const { type, data } = event;
    if (type === 'ping') {
      return;
    }
    switch (type) {
      case 'git/pr_count_change': {
        const { newPrCount, name } = data;
        const repo = this.dashboardData.git?.repos.find(({ name: n }) => name === n);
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
      case 'git/add_repo': {
        this.dashboardData.git?.repos.push(data.repo);
        break;
      }
      case 'git/remove_repo': {
        const { name } = data;
        const repoToRemoveIndex = this.dashboardData.git?.repos.findIndex(({ name: currName }) => currName === name) ?? -1;
        if (repoToRemoveIndex > -1) {
          this.dashboardData.git?.repos.splice(repoToRemoveIndex, 1);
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
   * Send a GET request to a host.
   * @param url URL to send the request
   * @return fetch response
   */
  protected abstract get(url: string): Promise<ResponseLike>;

  /**
   * Send a GET request to a host.
   * @param url URL to send the request
   * @param payload payload to send
   * @return fetch response
   */
  protected abstract put<T>(url: string, payload: T): Promise<ResponseLike>;

  /**
   * Send a QUERY request to a host
   * @param url URL to send the request
   * @param payload Payload to send
   */
  protected abstract query<T>(url: string, payload: T): Promise<ResponseLike>;

  /**
   * Send a DELETE request to a host
   * @param url URL to send the request to
   */
  protected abstract delete(url: string): Promise<ResponseLike>;

  protected abstract makeEventStreamHandler(url: string): EventStreamHandler;

  /**
   * Register a callback to executed whenever a server is changed, does not require
   * deregistration.
   * @param onSelectedServerChange Callback to fire whenever change happens.
   */
  public registerOnSelectedServerChange(onSelectedServerChange: (newServer: string) => void) {
    this.onSelectedServerChangeCallbacks.push(new WeakRef(onSelectedServerChange));
  }

  /**
   * Get previously selected server.
   */
  public get selectedServer(): string {
    return this._selectedServer;
  }

  /**
   * Set currently selected server
   */
  public set selectedServer(newServer: string) {
    if (newServer === this._selectedServer) {
      return;
    }
    this.previousStreamHandler?.abort();
    this._selectedServer = newServer;
    this.onSelectedServerChangeCallbacks.flatMap((ref) => {
      const maybeCallback = ref.deref();
      if (maybeCallback) {
        maybeCallback(newServer);
        return [ref];
      }
      // Otherwise if out of scope somewhere else toss!
      return [];
    });
    this.previousStreamHandler = this.makeEventStreamHandler(`http://${this._selectedServer}/events`);
    this.previousStreamHandler.run(this.update.bind(this));
  }

  public async getAvailableGitRepos(): Promise<string[]> {
    const response = await this.get(`http://${this.selectedServer}/resource/git`);
    if (response.status === 200) {
      return (await response.json()).repos as string[];
    }
    return [];
  }

  private async selectGitRepo(repo: string): Promise<Repo> {
    const resp = await this.put(`http://${this.selectedServer}/resource/git/${repo}/selected`, {});
    return resp.json() as Promise<Repo>;
  }

  private async unselectGitRepo(repo: string): Promise<boolean> {
    const resp = await this.delete(`http://${this.selectedServer}/resource/git/${repo}/selected`);
    return resp.status === 204;
  }

  public async setSelectedGitRepos(reposToSelect: string[]): Promise<void> {
    const { repos: selectedRepos } = await (await this.query(`http://${this.selectedServer}/resource/git`, { selected: true })).json() as { repos: string[] };
    const reposToActuallySelect = reposToSelect.filter(r => !selectedRepos.includes(r));
    const reposToUnselect = selectedRepos.filter(r => reposToSelect.includes(r));
    // We essentially calculate repos to unselect by finding those that were selected but no lnger should be
    // and to select by calculating repos to unselect from already selected repos.
    // Add some repos
    const addedRepos = await Promise.all(reposToActuallySelect.map(r => this.selectGitRepo(r)));
    // Remove the older ones
    await Promise.all(reposToUnselect.map(r => this.unselectGitRepo(r)));
    addedRepos.forEach(repo => this.update({ type: 'git/add_repo', data: { repo } }));
    // And remove the removed ones
    reposToUnselect.forEach(name => this.update({ type: 'git/remove_repo', data: { name } }));
  }
}

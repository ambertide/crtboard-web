import { APIService } from './APIService';

export class NullAPIService extends APIService {
  constructor() {
    super();
    this.dashboardData['asana'] = {
      cols: [
        {
          daily: false,
          name: 'Blocked',
          tasks: 5,
          type: 'BLOCKED',
        },
        {
          daily: true,
          name: 'Done',
          tasks: 6,
          type: 'DONE',
        },
        {
          daily: true,
          name: 'In Progress',
          tasks: 0,
          type: 'IN_PROGRESS',
        },
        {
          daily: true,
          name: 'To Do',
          tasks: 0,
          type: 'TODO',
        },
      ],
    };
    this.dashboardData['git'] = {
      repos: [
        {
          name: 'beemu',
          branch: 'feat/done',
          openPRs: 0,
        },
        {
          name: 'meow',
          branch: 'chore/cat/meow-meow-added',
          openPRs: 2,
        },
      ],
    };
  }

  public async pair(_host: string, _b64EncodedPublicKey: string): Promise<boolean> {
    return false;
  }

  public async getAvailable(): Promise<string[]> {
    return [];
  }

  protected async get(_host: string, _hostname?: string): Promise<Response> {
    return new Response(null);
  }

  protected async put<T>(_url: string, _payload: T, _hostname: string): Promise<Response> {
    return new Response(null);
  }

  protected async query<T>(_url: string, _payload: T, _hostname: string): Promise<Response> {
    return new Response(null);
  }

  protected async delete(_url: string, _hostname: string): Promise<Response> {
    return new Response(null);
  }
}

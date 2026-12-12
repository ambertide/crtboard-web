import { APIService } from './APIService';
import { KeyManager, type KeyObject as Host } from './KeyManager';
import { appendSignature, createSignature, webcrypto } from 'http-message-sig';

/**
 * Used to talk with the local crtboardd API
 */
export class LocalAPIService extends APIService {
  private keyManager: KeyManager;
  constructor() {
    super();
    this.keyManager = new KeyManager();
    // Still mock for now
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

  /**
   * Get headers with sign variables injected
   * @param request Request to sign
   * @param signature signature key
   * @returns The headers with sign keys added.
   */
  private async getSignHeaders(request: Request, signature: CryptoKeyPair): Promise<Headers> {
    const signer = webcrypto.signer(signature.privateKey);
    const signatureFields = await createSignature(request, {
      label: 'sig1',
      components: ['@method', '@authority', '@path', '@query', 'content-digest', 'timestamp', 'nonce', 'client-id'],
      parameters: { created: 1_700_000_000, alg: signer.algorithm, keyid: 'crtboard-client-key' },
      signer,
    });
    return appendSignature(request.headers, signatureFields);
  }

  /**
   * Digest the content of a request.
   * @param content Content to digest
   * @returns Base64 content-digest ready string.
   */
  private async digestContent(content: string) {
    const encoder = new TextEncoder();
    const contentBuffer = encoder.encode(content);
    const digest = await crypto.subtle.digest('SHA-512', contentBuffer);
    return `sha-512:=${new Uint8Array(digest).toBase64()}:`;
  }

  /**
   * Get the nonce and timestamp to add to payload
   */
  private getSignParams(): [string, string] {
    const nonce = crypto.randomUUID();
    const timestamp = `${Date.now()}`;
    return [nonce, timestamp];
  }

  /**
   * Headers array have a weird spread semantics so we
   * need to combine multiple header arrays thus...
   */
  private combineHeaders(...headersArrays: Headers[]) {
    return headersArrays.flatMap(h => [...h.entries()])
      .reduce(
        (accum,
          [hK, hV]) => {
          accum.set(hK, hV);
          return accum;
        }, new Headers(),
      );
  }

  public async get(url: string, signature?: CryptoKeyPair): Promise<Response> {
    if (!signature) {
      throw new Error('You can\'t send unsigned responses');
    } // Otherwise...

    const [nonce, timestamp] = this.getSignParams();
    const urlParsed = URL.parse(url);
    const contentDigest = await this.digestContent(urlParsed?.searchParams.toString() ?? '');
    const request = new Request(
      urlParsed?.toString() ?? url,
      {
        method: 'GET',
        headers: {
          'content-digest': contentDigest,
          nonce,
          timestamp,
          'client-id': await this.keyManager.getClientID(),
        },
      });

    return await fetch(request, { headers: this.combineHeaders(request.headers, await this.getSignHeaders(request, signature)) });
  }

  public async put(url: string, payload: Record<string, unknown>, signature?: CryptoKeyPair): Promise<Response> {
    if (!signature) {
      throw new Error('You can\'t send unsigned responses');
    }
    const [nonce, timestamp] = this.getSignParams();
    const contentDigest = await this.digestContent(JSON.stringify(payload));
    const request = new Request(url, { method: 'PUT', body: JSON.stringify(payload), headers: { 'content-digest': contentDigest, nonce, timestamp, 'client-id': await this.keyManager.getClientID() } });
    const signatureHeaders = await this.getSignHeaders(request, signature);
    const headers = this.combineHeaders(request.headers, signatureHeaders);
    return await fetch(request, { headers });
  };

  public async pair(hostname: string, b64EncodedPublicKey: string) {
    const { publicKeyBytes, keyPair } = await this.keyManager.createSignKey(hostname);
    await this.keyManager.importServerKey(hostname, b64EncodedPublicKey);
    const uid = await this.keyManager.getClientID();
    const result = await this.put(`http://${hostname}/pair/client/${uid}`, { serverPublicKey: b64EncodedPublicKey, clientPublicKey: publicKeyBytes.toBase64({ alphabet: 'base64url' }) }, keyPair);
    return result.status === 201;
  }

  /**
  * Check if a server is up.
  */
  private async healthCheck({ host, clientKey }: Host): Promise<boolean> {
    const { status } = await this.get(`http://${host}/status`, clientKey);
    return status === 200;
  }

  public async getAvailable(): Promise<string[]> {
    // Each key is a stored host.
    const recordedKeys = await this.keyManager.getKeys();
    // Now we need to run a healthcheck to see which ones are
    // recachable
    return (await Promise.all(recordedKeys.map(async h => await this.healthCheck(h) ? h.host : undefined))).filter(f => f !== undefined);
  }
};

import { AuthenticationError } from '../errors/AuthenticationError';
import { APIService } from './APIService';
import type { DataChangeEvent } from './DashboardData';
import type { EventStreamHandler } from './EventStreamHandler';
import { KeyManager, type KeyObject as Host } from './KeyManager';
import {
  appendSignature,
  createSignature,
  webcrypto,
  verifySignature,
  isSignatureError,
} from 'http-message-sig';
import { compactVerify } from 'jose';

type ValidatedResponse = Response & { isValid: boolean };

/**
 * Used to talk with the local crtboardd API, we override
 * the put and get to throw an error if a validation fails
 * allowing us to write the logic upstream on APIService by
 * composing HTTP methods.
 */
export class ValidatedAPIService extends APIService {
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

  /**
   * Try to validate the server response.
   */
  private async validateResponse(response: Response, serverKeyToValidate: CryptoKey) {
    try {
      await verifySignature(response, {
        policy: {
          algorithms: ['ml-dsa-44'],
          requiredComponents: ['nonce', 'timestamp'],
          requiredParameters: [],
          maxAge: 300,
        },
        resolveVerifier() {
          return webcrypto.verifier(serverKeyToValidate);
        },
      });
      return true;
    }
    catch (e) {
      if (isSignatureError(e)) {
        console.warn(`Unvalidated response body in ${response.url}: ${(e as Error).message}`);
        return false;
      }
      // But otherwise just throw again
      throw e;
    }
  }

  private async wrapResponse(response: Response, serverKeyToValidate: CryptoKey): Promise<ValidatedResponse> {
    (response as ValidatedResponse).isValid = await this.validateResponse(response, serverKeyToValidate);
    return response as ValidatedResponse;
  }

  // Discard the valiation status of a response, useful for explicitly unvalidated requests
  private discardValidation(response: ValidatedResponse): Response {
    return response;
  }

  // Throw an error for unvalidated response, if validated return body.
  private unwrapResponse(response: ValidatedResponse): Response {
    if (response.isValid) {
      return response;
    }
    throw new AuthenticationError('Unable to validate response');
  }

  /**
   * Get without checking response signature.
   * @param url
   * @param hostname
   */
  private async unsafeRequest<T>({
    method,
    url,
    payload,
  }: {
    method: 'GET' | 'PUT' | 'POST' | 'DELETE' | 'QUERY'
    url: string
    payload?: T
  }): Promise<ValidatedResponse> {
    const hostname = new URL(url).host;
    const [clientKeyToSign, serverKeyToValidate] = await this.keyManager.getKeysForServer(hostname);
    const [nonce, timestamp] = this.getSignParams();
    // Content-digest should calculate over empty for GET and DELETE
    const contentDigest = await this.digestContent(JSON.stringify(payload ?? ''));
    const request = new Request(url, { method, ...(payload ? { body: JSON.stringify(payload) } : {}), headers: { 'content-digest': contentDigest, nonce, timestamp, 'client-id': await this.keyManager.getClientID() } });
    const signatureHeaders = await this.getSignHeaders(request, clientKeyToSign);
    const headers = this.combineHeaders(request.headers, signatureHeaders);
    const resp = fetch(request, { headers });
    return this.wrapResponse(await resp, serverKeyToValidate);
  }

  protected async get(url: string): Promise<Response> {
    return this.unwrapResponse(await this.unsafeRequest({ method: 'GET', url }));
  }

  protected async put<T>(url: string, payload: T): Promise<Response> {
    return this.unwrapResponse(await this.unsafeRequest({ method: 'PUT', url, payload }));
  };

  protected async query<T>(url: string, payload: T): Promise<Response> {
    return this.unwrapResponse(await this.unsafeRequest({ method: 'QUERY', url, payload }));
  }

  protected async delete(url: string): Promise<Response> {
    return this.unwrapResponse(await this.unsafeRequest({ method: 'DELETE', url }));
  }

  private async parseEvent(event: string, serverKeyToValidate: CryptoKey) {
    try {
      const eventTypes = Object.groupBy(event.split('\n').map((l) => {
        const [type, data] = /(data|id|type): (.*)/.exec(l)?.slice(1, 3) ?? [];
        return { type, data };
      }), ({ type }) => type);
      const data = eventTypes['data']?.map(({ data }) => data)?.join('\n') ?? '';
      // Others are unnecessary.
      const actualData = await compactVerify(data, serverKeyToValidate, { algorithms: ['ML-DSA-44'] });
      const decoder = new TextDecoder('utf-8');
      const payload = decoder.decode(actualData.payload);
      return JSON.parse(payload);
    }
    catch (e) {
      return {
        type: 'invalid',
        data: (e as Error).message,
      };
    }
  }

  protected makeEventStreamHandler(url: string): EventStreamHandler {
    const abortController = new AbortController();
    return {
      run: async (onEventArrive) => {
        const resp = await this.unsafeRequest<unknown>({
          method: 'GET',
          url,
        }).then(this.discardValidation);
        const stream = resp.body?.pipeThrough(new TextDecoderStream());
        const reader = stream?.getReader();
        const hostname = new URL(url).host;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const [_, serverKeyToValidate] = await this.keyManager.getKeysForServer(hostname);
        while (true) {
          console.log('reading');
          const maybeEvent = await Promise.any([
            reader?.read(),
            new Promise<boolean>(resolve => abortController.signal.addEventListener('abort', () => resolve(false))),
          ]) as ReadableStreamReadResult<string> | false;
          if (maybeEvent === false || maybeEvent.done) {
            break; // Breaks out of the listener loop
          }
          // Otherwise it is a stream result.
          const event = await this.parseEvent((maybeEvent as ReadableStreamReadResult<string>).value ?? '', serverKeyToValidate);
          onEventArrive(event as unknown as DataChangeEvent);
        }
      },

      abort: abortController.abort,
    };
  }

  public async pair(hostname: string, b64EncodedPublicKey: string) {
    const { publicKeyBytes } = await this.keyManager.createSignKey(hostname);
    await this.keyManager.importServerKey(hostname, b64EncodedPublicKey);
    const uid = await this.keyManager.getClientID();
    const result = this.discardValidation(await this.unsafeRequest({
      method: 'PUT',
      url: `http://${hostname}/pair/client/${uid}`,
      payload: { serverPublicKey: b64EncodedPublicKey, clientPublicKey: publicKeyBytes.toBase64({ alphabet: 'base64url' }) },
    }));
    return result.status === 201;
  }

  /**
  * Check if a server is up.
  */
  private async healthCheck({ host }: Host): Promise<boolean> {
    try {
      const { status } = await this.get(`http://${host}/status`);
      return status === 200;
    }
    catch (e) {
      if (e instanceof AuthenticationError) {
        return false;
      }
      throw e;
    }
  }

  public async getAvailable(): Promise<string[]> {
    // Each key is a stored host.
    const recordedKeys = await this.keyManager.getKeys();
    // Now we need to run a healthcheck to see which ones are
    // recachable
    return (await Promise.all(recordedKeys.map(async h => await this.healthCheck(h) ? h.host : undefined))).filter(f => f !== undefined);
  }
};

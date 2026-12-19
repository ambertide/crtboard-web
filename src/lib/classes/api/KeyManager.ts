import { openDB, type IDBPDatabase, type DBSchema } from 'idb';

type InterimKeyObject = {
  host: string
  clientKey: CryptoKeyPair
};

export type KeyObject = {
  serverKey: CryptoKey
} & InterimKeyObject;

interface KeyDB extends DBSchema {
  'props': {
    key: string
    value: {
      key: string
      value: string
    }
  }
  'interim-keys': {
    key: string
    value: InterimKeyObject
  }
  'keys': {
    value: KeyObject
    key: string
  }
}

export class KeyManager {
  db?: IDBPDatabase<KeyDB>;

  constructor() {
  }

  private async prepare() {
    if (!this.db) {
      const db = await openDB<KeyDB>('crtboard', 3, {
        upgrade: (db) => {
          db.createObjectStore('props');
          db.createObjectStore('keys', {
            keyPath: 'host',
          });
          db.createObjectStore('interim-keys', {
            keyPath: 'host',
          });
        },
      });
      this.db = db;
      console.log(await this.db.get('props', 'id'));
      if (!(await this.db.get('props', 'id'))) {
        await this.db?.put('props', { key: 'id', value: crypto.randomUUID() }, 'id');
        await this.db?.put('props', { key: 'created', value: new Date().toISOString() }, 'created');
      }
    }
  }

  /**
   * Put an interim key that is not paired yet
   * to the db for future pairing
   */
  private async putInterimKey(host: string, clientKey: CryptoKeyPair) {
    await this.prepare();
    await this.db?.put('interim-keys', { host, clientKey });
  }

  /**
   * Promote an interim key to a concrete
   * key pair by binding it with the server key.
   */
  private async promoteInterimKey(host: string, serverKey: CryptoKey) {
    await this.prepare();
    const key = await this.db?.get('interim-keys', host);
    if (key) {
      await this.db?.put('keys', { ...key, serverKey });
      // Delete old interin key
      await this.db?.delete('interim-keys', host);
    }
  }

  /**
   * Ascertain if the security level of the API connection is high,
   * ie: if the browser supports PQC at WebCrypto level
   */
  public get isHighSecurity(): boolean {
    // @ts-ignore: Experimental in chrome.
    return crypto.subtle?.supports?.('sign', 'ML-DSA-44');
  }

  /**
   * Provision a key pair for the API, saves
   * the private key to indexeddb
   */
  private async provisionKeyPair() {
    const keyPair = await crypto.subtle.generateKey('ML-DSA-44', false, ['sign', 'verify']);
    const publicKeyBytes = new Uint8Array(
      // this whole portion is taken from
      // https://developer.chrome.com/docs/modern-web-guidance/guides/security/digital-signatures
      // @ts-ignore: This works in this path,
      await crypto.subtle.exportKey('raw-public', (keyPair as CryptoKeyPair).publicKey),
    );
    return {
      suite: 'ML-DSA-44',
      keyFormat: 'raw-public',
      keyPair,
      publicKeyBytes,
    };
  }

  /**
   * Create a sign key and get the private
   * portion, store the public key on localhost
   */
  public async createSignKey(hostname: string) {
    const {
      publicKeyBytes,
      keyPair,
    } = await this.provisionKeyPair();
    await this.putInterimKey(hostname, keyPair as CryptoKeyPair);
    return {
      keyPair: keyPair as CryptoKeyPair,
      publicKeyBytes,
    };
  }

  /**
   * Import public sign key of server
   */
  public async importServerKey(hostname: string, b64EncodedPublicKey: string) {
    // @ts-ignore: same as noted.
    const serverKey = await crypto.subtle.importKey('raw-public', Uint8Array.fromBase64(b64EncodedPublicKey, { alphabet: 'base64url' }), 'ML-DSA-44', true, ['verify']);
    await this.promoteInterimKey(hostname, serverKey);
  }

  public async getKeysForServer(hostname: string): Promise<[CryptoKeyPair, CryptoKey]> {
    await this.prepare();
    const { clientKey, serverKey } = await this.db?.get('keys', hostname) ?? {};
    if (!clientKey) {
      throw new Error('Unable to get keypair for client/server connection');
    }
    return [clientKey as CryptoKeyPair, serverKey as CryptoKey];
  }

  public async getClientID() {
    await this.prepare();
    return (await this.db?.get('props', 'id'))?.value ?? '';
  }

  public async getKeys() {
    await this.prepare();
    return (await this.db?.getAll('keys')) ?? [];
  }
}

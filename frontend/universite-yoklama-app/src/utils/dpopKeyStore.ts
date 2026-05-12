

const DB_NAME = 'dpop-key-store';
const DB_VERSION = 1;
const STORE_NAME = 'keys';
const KEY_ID = 'dpop-key-pair';


function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function dbGet<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function dbPut(db: IDBDatabase, key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function dbDelete(db: IDBDatabase, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}


let cachedKeyPair: CryptoKeyPair | null = null;
let cachedPublicJwk: JsonWebKey | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 30 * 60 * 1000;


export async function getDPoPKeyPair(): Promise<CryptoKeyPair> {
  if (cachedKeyPair && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedKeyPair;
  }

  try {
    const db = await openDB();
    const existing = await dbGet<CryptoKeyPair>(db, KEY_ID);

    if (existing) {
      if (cachedKeyPair !== existing) cachedPublicJwk = null;
      cachedKeyPair = existing;
      cacheTimestamp = Date.now();
      return existing;
    }

    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'ECDSA',
        namedCurve: 'P-256',
      },
      false,
      ['sign', 'verify']
    );

    await dbPut(db, KEY_ID, keyPair);
    cachedKeyPair = keyPair;
    cachedPublicJwk = null;
    cacheTimestamp = Date.now();
    return keyPair;
  } catch (error) {
    console.warn('IndexedDB kullanılamıyor, in-memory key oluşturuluyor:', error);
    const keyPair = await crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign', 'verify']
    );
    cachedKeyPair = keyPair;
    cachedPublicJwk = null;
    cacheTimestamp = Date.now();
    return keyPair;
  }
}


export async function exportPublicKeyAsJwk(): Promise<JsonWebKey> {
  if (cachedPublicJwk && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedPublicJwk;
  }
  const keyPair = await getDPoPKeyPair();
  const jwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  cachedPublicJwk = jwk;
  return jwk;
}


export async function clearDPoPKeyPair(): Promise<void> {
  cachedKeyPair = null;
  cachedPublicJwk = null;
  cacheTimestamp = 0;
  try {
    const db = await openDB();
    await dbDelete(db, KEY_ID);
  } catch {
  }
}


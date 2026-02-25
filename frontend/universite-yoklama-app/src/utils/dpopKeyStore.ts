/**
 * DPoP Key Store — IndexedDB'de ES256 CryptoKeyPair saklar/yükler.
 * Private key extractable: false olarak oluşturulur (TPM/Secure Enclave benzeri güvenlik).
 *
 * Kullanım:
 *   const keyPair = await getDPoPKeyPair();      // Mevcut key varsa yükle, yoksa oluştur
 *   const jwk = await exportPublicKeyAsJwk();     // Public key'i JWK olarak export et
 *   await clearDPoPKeyPair();                      // Logout'ta çağrılır
 */

const DB_NAME = 'dpop-key-store';
const DB_VERSION = 1;
const STORE_NAME = 'keys';
const KEY_ID = 'dpop-key-pair';

// ==================== IndexedDB Helpers ====================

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

// ==================== Key Management ====================

/**
 * Mevcut DPoP key pair'i yükler veya yeni bir tane oluşturur.
 * Private key extractable: false — sadece imzalama için kullanılabilir.
 */
export async function getDPoPKeyPair(): Promise<CryptoKeyPair> {
  try {
    const db = await openDB();
    const existing = await dbGet<CryptoKeyPair>(db, KEY_ID);

    if (existing) {
      return existing;
    }

    // Yeni ES256 (P-256 ECDSA) key pair oluştur
    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'ECDSA',
        namedCurve: 'P-256',
      },
      false, // extractable: false — private key export edilemez
      ['sign', 'verify']
    );

    await dbPut(db, KEY_ID, keyPair);
    return keyPair;
  } catch (error) {
    // IndexedDB kullanılamıyorsa (private browsing vb.) in-memory fallback
    console.warn('IndexedDB kullanılamıyor, in-memory key oluşturuluyor:', error);
    return crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign', 'verify']
    );
  }
}

/**
 * Public key'i JWK formatında export eder.
 * DPoP proof header'ına gömülür.
 */
export async function exportPublicKeyAsJwk(): Promise<JsonWebKey> {
  const keyPair = await getDPoPKeyPair();
  return crypto.subtle.exportKey('jwk', keyPair.publicKey);
}

/**
 * Key pair'i siler — logout sonrası çağrılır.
 * Forward secrecy: yeni session = yeni key pair.
 */
export async function clearDPoPKeyPair(): Promise<void> {
  try {
    const db = await openDB();
    await dbDelete(db, KEY_ID);
  } catch {
    // IndexedDB hatası — kritik değil
  }
}

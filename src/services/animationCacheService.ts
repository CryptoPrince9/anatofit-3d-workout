import * as FileSystem from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import { getAnimationDownloadUrl } from './firebaseService';

const CACHE_FOLDER = `${FileSystem.cacheDirectory ?? ''}anatofit_anim_cache/`;
const MAX_CACHE_BYTES = 60 * 1024 * 1024; // Strict 60 MB ceiling to keep Android storage tiny

interface CacheEntryMeta {
  localUri: string;
  sizeBytes: number;
  lastAccessedMs: number;
}

const memoryIndex = new Map<string, CacheEntryMeta>();
let initialized = false;

async function ensureCacheDir(): Promise<void> {
  if (initialized || !FileSystem.cacheDirectory) return;
  const info = await FileSystem.getInfoAsync(CACHE_FOLDER);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(CACHE_FOLDER, { intermediates: true });
  }
  initialized = true;
}

async function computeCacheFileName(storagePath: string): Promise<string> {
  const ext = storagePath.endsWith('.json') ? '.json' : '.mp4';
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    storagePath
  );
  return `${digest.slice(0, 24)}${ext}`;
}

/**
 * Evicts Least-Recently-Used (LRU) cached MP4/Lottie loops whenever total cache exceeds 60 MB.
 */
async function enforceLruBudget(): Promise<void> {
  let totalBytes = 0;
  for (const entry of memoryIndex.values()) {
    totalBytes += entry.sizeBytes;
  }
  if (totalBytes <= MAX_CACHE_BYTES) return;

  const sortedOldestFirst = Array.from(memoryIndex.entries()).sort(
    (a, b) => a[1].lastAccessedMs - b[1].lastAccessedMs
  );

  for (const [key, entry] of sortedOldestFirst) {
    if (totalBytes <= MAX_CACHE_BYTES * 0.8) break;
    try {
      await FileSystem.deleteAsync(entry.localUri, { idempotent: true });
      totalBytes -= entry.sizeBytes;
      memoryIndex.delete(key);
    } catch {
      // Ignore transient filesystem cleanup errors
    }
  }
}

/**
 * Resolves a compressed anatomical MP4 loop or Lottie animation from local disk cache first,
 * downloading from Firebase Cloud Storage only on cache miss. Returns `null` when offline
 * so `Anatomical3DViewport` seamlessly renders real-time WebGL/Three.js muscle animations.
 */
export async function resolveCachedAnimationAsset(
  storagePath: string
): Promise<string | null> {
  try {
    if (!FileSystem.cacheDirectory) return null;
    await ensureCacheDir();

    const fileName = await computeCacheFileName(storagePath);
    const localUri = `${CACHE_FOLDER}${fileName}`;

    const diskInfo = await FileSystem.getInfoAsync(localUri);
    if (diskInfo.exists) {
      memoryIndex.set(storagePath, {
        localUri,
        sizeBytes: diskInfo.size ?? 0,
        lastAccessedMs: Date.now(),
      });
      return localUri;
    }

    const remoteUrl = await getAnimationDownloadUrl(storagePath);
    if (!remoteUrl) return null;

    const downloadRes = await FileSystem.downloadAsync(remoteUrl, localUri);
    if (downloadRes.status === 200) {
      const savedInfo = await FileSystem.getInfoAsync(localUri);
      memoryIndex.set(storagePath, {
        localUri: downloadRes.uri,
        sizeBytes: savedInfo.exists ? savedInfo.size ?? 0 : 0,
        lastAccessedMs: Date.now(),
      });
      await enforceLruBudget();
      return downloadRes.uri;
    }
    return null;
  } catch {
    // Graceful offline fallback -> real-time procedural 3D WebGL skeleton/muscle engine
    return null;
  }
}

/**
 * Non-blocking background prefetch of the next exercise's animation loop during rest intervals.
 */
export function prefetchNextExerciseAsset(storagePath: string): void {
  void resolveCachedAnimationAsset(storagePath);
}

import "server-only";

type CacheEntry<T> = {
  expiresAt: number;
  promise: Promise<T>;
};

const cache = new Map<string, CacheEntry<unknown>>();

function getTtlMs() {
  const configuredSeconds = Number(process.env.IDEMPOTENCY_TTL_SECONDS ?? "7200");
  const seconds = Number.isFinite(configuredSeconds)
    ? Math.max(60, Math.floor(configuredSeconds))
    : 7200;
  return seconds * 1000;
}

function purgeExpired(now: number) {
  for (const [key, value] of cache.entries()) {
    if (value.expiresAt <= now) {
      cache.delete(key);
    }
  }
}

export async function withIdempotency<T>(
  scope: string,
  key: string,
  compute: () => Promise<T>
) {
  const now = Date.now();
  purgeExpired(now);
  const scopedKey = `${scope}:${key.trim()}`;
  const existing = cache.get(scopedKey) as CacheEntry<T> | undefined;

  if (existing && existing.expiresAt > now) {
    return { value: await existing.promise, replayed: true };
  }

  const promise = compute();
  const entry: CacheEntry<T> = { promise, expiresAt: now + getTtlMs() };
  cache.set(scopedKey, entry);

  try {
    const value = await promise;
    return { value, replayed: false };
  } catch (error) {
    cache.delete(scopedKey);
    throw error;
  }
}


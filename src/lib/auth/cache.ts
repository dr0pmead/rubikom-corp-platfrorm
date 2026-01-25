// LocalStorage cache for user existence checks

export interface CacheEntry {
    exists: boolean;
    timestamp: number;
    ttl: number;
}

export interface UserCache {
    [identifier: string]: CacheEntry;
}

const CACHE_KEY = "auth_user_cache";
const DEFAULT_TTL = 3600000; // 1 hour in milliseconds

/**
 * Get cache from localStorage
 */
function getCache(): UserCache {
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        return cached ? JSON.parse(cached) : {};
    } catch {
        return {};
    }
}

/**
 * Save cache to localStorage
 */
function saveCache(cache: UserCache): void {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch (error) {
        console.error("Failed to save cache:", error);
    }
}

/**
 * Check if cache entry is still valid
 */
function isValidEntry(entry: CacheEntry): boolean {
    const now = Date.now();
    return now - entry.timestamp < entry.ttl;
}

/**
 * Get cached user existence result
 */
export function getCachedUserExists(identifier: string): boolean | null {
    const cache = getCache();
    const entry = cache[identifier];

    if (!entry) return null;

    if (!isValidEntry(entry)) {
        // Entry expired, remove it
        delete cache[identifier];
        saveCache(cache);
        return null;
    }

    return entry.exists;
}

/**
 * Cache user existence result
 */
export function cacheUserExists(
    identifier: string,
    exists: boolean,
    ttl: number = DEFAULT_TTL
): void {
    const cache = getCache();

    cache[identifier] = {
        exists,
        timestamp: Date.now(),
        ttl,
    };

    saveCache(cache);
}

/**
 * Clear all cache
 */
export function clearCache(): void {
    try {
        localStorage.removeItem(CACHE_KEY);
    } catch (error) {
        console.error("Failed to clear cache:", error);
    }
}

/**
 * Clear expired entries
 */
export function cleanupCache(): void {
    const cache = getCache();
    const cleaned: UserCache = {};

    Object.entries(cache).forEach(([identifier, entry]) => {
        if (isValidEntry(entry)) {
            cleaned[identifier] = entry;
        }
    });

    saveCache(cleaned);
}

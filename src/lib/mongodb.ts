import { MongoClient, type Db } from "mongodb";

/**
 * Shared MongoDB connection for the Vercel serverless runtime.
 *
 * Root cause this module fixes: the MongoDB driver permanently poisons a
 * client after ONE failed connect attempt — `MongoClient._connect()` closes
 * the topology on error (`topology.close()`), and every later operation on
 * that client throws `MongoTopologyClosedError: Topology is closed` until
 * `client.connect()` is called again. A module-scope client that is never
 * reconnected therefore breaks every request in a warm serverless instance
 * after a single transient failure (and Better Auth's fire-and-forget index
 * creation fails with it).
 *
 * Guarantees:
 *  - ONE MongoClient + ONE connect promise cached on `globalThis`
 *    (survives HMR and is reused across requests in the same instance).
 *  - Concurrent requests share a single connect attempt (promise cache +
 *    the driver's own `connectionLock` dedupe).
 *  - A failed attempt clears the cached promise so the NEXT request retries
 *    with a fresh `connect()` — which rebuilds the topology instead of
 *    reusing the closed one — instead of failing until a cold start.
 *  - A client whose topology was closed after a successful connect is
 *    reconnected, never handed out closed (`withConnectionGate` awaits this
 *    before every Better Auth database operation).
 *  - `client.close()` is NEVER called: connections live for the lifetime of
 *    the runtime instance.
 */

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = "PizzaHub";

interface MongoCache {
    client: MongoClient;
    /** In-flight or settled connect attempt; `undefined` = no attempt cached. */
    connectPromise?: Promise<MongoClient>;
    /** True while an attempt is running (false once it settled). */
    connecting: boolean;
    /** True after at least one successful connect. */
    connected: boolean;
}

/** Stable key so HMR re-evaluations reuse the same cache. */
const CACHE_KEY = "__pizzahub_mongo_cache_v1";

function getCache(): MongoCache {
    const globals = globalThis as Record<string, unknown>;
    let cache = globals[CACHE_KEY] as MongoCache | undefined;
    if (!cache) {
        if (!MONGODB_URI) {
            throw new Error(
                "MONGODB_URI is not set. Add it to the environment (Vercel: Project Settings → Environment Variables)."
            );
        }
        // Constructed once per runtime. Connecting is lazy: `ensureMongoConnected()`
        // (or the driver's first operation) opens the connection.
        cache = { client: new MongoClient(MONGODB_URI), connecting: false, connected: false };
        globals[CACHE_KEY] = cache;
    }
    return cache;
}

/** The shared MongoClient — created once per runtime, never closed. */
export function getMongoClient(): MongoClient {
    return getCache().client;
}

/** The shared `PizzaHub` database, bound to the shared client. */
export function getDatabase(): Db {
    return getCache().client.db(DB_NAME);
}

/**
 * `MongoClient.topology` exists at runtime but is excluded from the public
 * driver types. True only when the topology exists AND is CONNECTED — a
 * failed connect or an explicit close leaves it closed/absent.
 */
function isTopologyConnected(client: MongoClient): boolean {
    const topology = (client as unknown as { topology?: { isConnected?: () => boolean } }).topology;
    return topology?.isConnected?.() === true;
}

/**
 * Resolves once the shared client is connected. Safe to call on every request:
 * concurrent callers share one attempt, failed attempts are retried on the
 * next call, and a closed topology is reconnected instead of reused.
 */
export function ensureMongoConnected(): Promise<MongoClient> {
    const cache = getCache();
    const { client } = cache;

    if (cache.connectPromise) {
        // A pending attempt is already working; a settled one is only usable
        // while its topology is still connected.
        const usable = cache.connecting || (cache.connected && isTopologyConnected(client));
        if (usable) return cache.connectPromise;
        // The client was closed after a successful connect: drop the stale
        // promise so we reconnect rather than reuse a closed client.
        cache.connectPromise = undefined;
        cache.connected = false;
    }

    cache.connecting = true;
    const attempt = client
        .connect()
        .then(() => {
            cache.connecting = false;
            cache.connected = true;
            return client;
        })
        .catch((error: unknown) => {
            // A failed connect closes the topology (driver behaviour). Clear the
            // cached promise so the NEXT request starts a fresh attempt: calling
            // `connect()` again rebuilds the topology, so one transient failure
            // no longer poisons the instance until a cold start.
            cache.connecting = false;
            cache.connected = false;
            cache.connectPromise = undefined;
            throw error;
        });
    cache.connectPromise = attempt;
    return attempt;
}

/**
 * Wraps the Better Auth database adapter so every operation first awaits
 * `ensureMongoConnected()`. Better Auth performs all persistence through this
 * object, so no auth database call (including its index creation) can ever
 * reach a closed topology, while auth and application data keep sharing the
 * single connection lifecycle above.
 */
export function withConnectionGate<T extends object>(target: T): T {
    const gate = <R>(call: () => R): Promise<R> => ensureMongoConnected().then(call);

    const handler: ProxyHandler<T> = {
        get(object, property) {
            const value = Reflect.get(object, property) as unknown;
            if (typeof value !== "function") return value;
            const method = value as (...args: unknown[]) => unknown;
            return (...args: unknown[]) => gate(() => method.apply(object, args));
        },
    };
    if (typeof target === "function") {
        handler.apply = (object, thisArg, args) =>
            gate(() => Reflect.apply(object as unknown as (...callArgs: unknown[]) => unknown, thisArg, args));
    }
    return new Proxy(target, handler);
}

import animeListManager from './DataManagers/AnimeListManager';

/** @typedef {'idle' | 'loading' | 'ready' | 'error'} AnimeDataLoadStatus */

const listeners = new Set();

/** @type {AnimeDataLoadStatus} */
let status = 'idle';
let error = null;
/** @type {Promise<boolean> | null} */
let loadPromise = null;

function getSnapshot() {
    return {
        status,
        error,
        isReady: status === 'ready',
        isLoading: status === 'loading',
    };
}

function notifyListeners() {
    const snapshot = getSnapshot();
    listeners.forEach((callback) => {
        try {
            callback(snapshot);
        } catch (err) {
            console.error('appBootstrap listener error:', err);
        }
    });
}

/**
 * Subscribe to anime data load lifecycle. Callback runs immediately with current state.
 * @param {(snapshot: ReturnType<typeof getSnapshot>) => void} callback
 * @returns {() => void} unsubscribe
 */
export function subscribeAnimeDataLoad(callback) {
    listeners.add(callback);
    callback(getSnapshot());
    return () => listeners.delete(callback);
}

export function getAnimeDataLoadState() {
    return getSnapshot();
}

/**
 * Application-level preload: fetches remote anime list once and notifies subscribers.
 * Safe to call from multiple places; shares the same in-flight promise.
 */
export function ensureAnimeDataLoaded() {
    if (status === 'ready') {
        return Promise.resolve(true);
    }
    if (loadPromise) {
        return loadPromise;
    }

    status = 'loading';
    error = null;
    notifyListeners();

    loadPromise = animeListManager
        .initFromRemoteData()
        .then(() => {
            status = 'ready';
            error = null;
            notifyListeners();
            return true;
        })
        .catch((err) => {
            status = 'error';
            error = err;
            loadPromise = null;
            notifyListeners();
            throw err;
        });

    return loadPromise;
}

/** Start preload without awaiting (used by AppProvider on mount). */
export function startAnimeDataPreload() {
    ensureAnimeDataLoaded().catch((err) => {
        console.error('Anime data preload failed:', err);
    });
}

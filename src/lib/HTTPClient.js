import axios from 'axios';

class HTTPClient {
    constructor() {
        // All browser traffic goes through same-origin Next.js BFF routes.
        // No hardcoded Customer-Id or API bearer token ever lives in client JS.
        this.axios = axios.create({
            baseURL: '/api/ahs',
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }

    async getAuthStatus() {
        const response = await axios.get('/api/auth/me');
        return response.data;
    }

    async signOut() {
        const response = await axios.post('/api/auth/sign-out');
        return response.data;
    }

    async searchAnime(query, limit = 12) {
        const response = await axios.get('/api/aks/search', {
            params: { q: query, limit },
        });
        return response.data?.success && Array.isArray(response.data.data) ? response.data.data : [];
    }

    async getBulkAnimeData(animeList) {
        if (!Array.isArray(animeList) || animeList.length === 0) return [];
        const response = await axios.post('/api/aks/subjects/batch', {
            ids: animeList,
        });
        return response.data?.success && Array.isArray(response.data.data) ? response.data.data : [];
    }

    async getAnimeById(animeId) {
        const response = await axios.get(`/api/aks/subjects/${encodeURIComponent(String(animeId))}`);
        return response.data?.success ? response.data.data : null;
    }

    async upsertExternalMappings(animeId, { tmdbId, tmdbSeasonId, tmdbEpisodeOffset, mikananiId, format }) {
        const response = await axios.put(
            `/api/aks/subjects/${encodeURIComponent(String(animeId))}/mappings`,
            { tmdbId, tmdbSeasonId, tmdbEpisodeOffset, mikananiId, format },
            { headers: { 'Content-Type': 'application/json' } }
        );
        return response.data;
    }

    async getCustomerCollectionData() {
        try {
            const response = await this.axios.get('/collection');
            return response.data.success && response.data.data ? response.data.data : [];
        } catch (error) {
            console.error('Error getting customer collection data:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to get customer collection data',
                data: null,
            };
        }
    }

    async getAnimeKeywords(animeId) {
        try {
            const response = await this.axios.get(`/anime/${encodeURIComponent(animeId)}/searchkeywords`);
            return response.data.success && response.data.data ? response.data.data : [];
        } catch (error) {
            console.error('Error getting anime keywords:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to get anime keywords',
                data: null,
            };
        }
    }

    async listTorrentLink(rssUrl) {
        try {
            const response = await this.axios.post('/downloads/torrent/mikanani', { rssUrl });
            return response.data.success && response.data.data ? response.data.data : [];
        } catch (error) {
            console.error('Error list torrent link data:', error);
        }
    }

    async listDownloadFolder(pathList) {
        try {
            // Local filesystem scanning runs in Next.js server-side Node API route.
            const response = await axios.post('/api/downloads/scan', pathList, {
                headers: { 'Content-Type': 'application/json' },
            });
            return response.data.success && response.data.data ? response.data.data : [];
        } catch (error) {
            console.error('Error list download folder data:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to scan download folder',
                data: null,
            };
        }
    }

    async collectAnime({ aksSubjectId, mikananiId, subtitle }) {
        try {
            if (mikananiId && String(mikananiId).trim() !== '') {
                await this.upsertExternalMappings(aksSubjectId, { mikananiId });
            }
            const response = await this.axios.post('/collection/anime/add', {
                aksSubjectId,
                preferredSubtitle: subtitle,
            });
            if (!response.data?.success) {
                return response.data;
            }
            const merged = await this.getAnimeById(aksSubjectId);
            return {
                success: true,
                message: 'Collection updated successfully',
                data: merged,
            };
        } catch (error) {
            console.error('Error collecting anime:', error);
            return {
                success: false,
                message: error.response?.data?.message || error.message || 'Failed to collect anime',
                data: null,
            };
        }
    }

    async deleteCollectedAnime(animeData) {
        try {
            // Soft-uncollect (statusType=65, status=0) so Cour/Trakt watch history is preserved
            // and future Trakt syncs respect the tombstone instead of re-adding the anime.
            const response = await this.axios.delete('/collection/anime', {
                data: { mode: 'soft', ...animeData },
            });
            return response.data;
        } catch (error) {
            console.error('Error deleting collected anime:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to delete collected anime',
                data: null,
            };
        }
    }

    async updateAnimeCollection({ animeId, mikananiId, subtitle, addtionalInfo = {} }) {
        try {
            const hasTmdb = addtionalInfo.tmdbId !== undefined && addtionalInfo.tmdbId !== null && String(addtionalInfo.tmdbId).trim() !== '';
            const hasMikan = mikananiId !== undefined && mikananiId !== null && String(mikananiId).trim() !== '';
            if (hasTmdb || hasMikan) {
                await this.upsertExternalMappings(animeId, {
                    tmdbId: addtionalInfo.tmdbId,
                    tmdbSeasonId: addtionalInfo.tmdbSeasonId,
                    tmdbEpisodeOffset: addtionalInfo.tmdbEpisodeOffset,
                    format: addtionalInfo.format,
                    mikananiId,
                });
            }

            await this.updateAdditionalAnimeData(animeId, {
                preferredFileName: addtionalInfo.preferredFileName,
                preferredFolderPath: addtionalInfo.preferredFolderPath,
                nsfwFolder: addtionalInfo.nsfwFolder,
                preferredSubtitle: subtitle,
                searchKeywords: addtionalInfo.searchKeywords,
            });

            const merged = await this.getAnimeById(animeId);
            return {
                success: true,
                message: 'Success',
                data: merged,
            };
        } catch (error) {
            console.error('Error updating anime collection:', error);
            return {
                success: false,
                message: error.response?.data?.message || error.message || 'Failed to update anime',
                data: null,
            };
        }
    }

    async updateAdditionalAnimeData(animeId, {
        preferredFileName,
        preferredFolderPath,
        nsfwFolder,
        preferredSubtitle,
        searchKeywords,
    }) {
        const requestBody = {
            preferredFileName,
            preferredFolderPath,
            nsfwFolder,
            preferredSubtitle,
            searchKeywords,
        };
        const response = await this.axios.put(`/anime/${encodeURIComponent(animeId)}/preferences`, requestBody);
        return response.data;
    }

    async updateCollectionStatus({ contentType, contentId, refId, statusType, status, context }) {
        const payload = {
            contentType,
            contentId: String(contentId),
            refId: String(refId),
            statusType,
            status,
            context,
        };
        if (!this.validateCollectionStatusObject(payload)) {
            return {
                success: false,
                message: 'Invalid collection status object',
                data: null,
            };
        }
        const response = await this.axios.post('/collection/status', payload);
        return response.data;
    }

    async updateBulkCollectionStatus(collectionStatusList) {
        const normalized = collectionStatusList.map((item) => ({
            ...item,
            contentId: item.contentId !== undefined && item.contentId !== null ? String(item.contentId) : '',
            refId: item.refId !== undefined && item.refId !== null ? String(item.refId) : '',
        }));
        for (const collectionStatus of normalized) {
            if (!this.validateCollectionStatusObject(collectionStatus)) {
                return {
                    success: false,
                    message: 'Invalid collection status object',
                    data: null,
                };
            }
        }
        const response = await this.axios.post('/collection/status/bulk', normalized);
        return response.data;
    }

    validateCollectionStatusObject(item) {
        if (item.contentType !== 2 && item.contentType !== 7) {
            return false;
        }
        return Boolean(item.contentId && item.refId && item.statusType);
    }
}

const httpClient = new HTTPClient();
export default httpClient;

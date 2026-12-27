import axios from 'axios';

class HTTPClient {
    constructor() {
        this.baseUrl = process.env.API_ENDPOINT || 'http://localhost:3008';
        this.token = '';
        this.axios = axios.create({
            baseURL: this.baseUrl,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`,
                'Customer-Id': 60000215,
            },
        });
    }

    async searchAnime(query, limit = 12) {
        const response = await this.axios.get('/api/anime/search', {
            params: { q: query, limit },
        });
        return response.data?.success && Array.isArray(response.data.data) ? response.data.data : [];
    }

    async getBulkAnimeData(animeList) {
        if (!Array.isArray(animeList) || animeList.length === 0) return [];
        const response = await this.axios.get(`/api/anime/bulk/${animeList.map(encodeURIComponent).join(',')}`);
        return response.data.success && response.data.data ? response.data.data : [];
    }

    async getCustomerCollectionData() {
        try {
            const response = await this.axios.get('/api/collection');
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
            const response = await this.axios.get(`/api/anime/${encodeURIComponent(animeId)}/searchkeywords`);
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
            const response = await this.axios.post('/api/downloads/torrent/mikanani', { rssUrl });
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
            const response = await this.axios.post('/api/collection/anime/add', {
                aksSubjectId,
                mikananiId,
                subtitle,
            });
            return response.data;
        } catch (error) {
            console.error('Error collecting anime:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to collect anime',
                data: null,
            };
        }
    }

    async deleteCollectedAnime(animeData) {
        try {
            const response = await this.axios.delete('/api/collection/anime', { data: animeData });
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

    async updateAnimeCollection({ animeId, mikananiId, subtitle, addtionalInfo }) {
        const requestBody = [{
            contentType: 2,
            contentId: String(animeId),
            refId: String(animeId),
            customerId: 60000215,
            statusType: 66,
            status: subtitle ? 1 : 0,
            context: subtitle ? subtitle : '',
        }];
        await this.updateBulkCollectionStatus(requestBody);
        return await this.updateAdditionalAnimeData(animeId, {
            ...addtionalInfo,
            mikananiId,
        });
    }

    async updateAdditionalAnimeData(animeId, {
        tmdbId,
        tmdbSeasonId,
        mikananiId,
        preferredFileName,
        preferredFolderPath,
        nsfwFolder,
        searchKeywords,
        tmdbEpisodeOffset,
    }) {
        const requestBody = {
            tmdbId,
            tmdbSeasonId,
            mikananiId,
            preferredFileName,
            preferredFolderPath,
            nsfwFolder,
            searchKeywords,
            tmdbEpisodeOffset,
        };
        const response = await this.axios.post(`/api/anime/${encodeURIComponent(animeId)}/update`, requestBody);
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
        const response = await this.axios.post('/api/collection/status', payload);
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
        const response = await this.axios.post('/api/collection/status/bulk', normalized);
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

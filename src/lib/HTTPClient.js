import axios from 'axios';

class HTTPClient {
    constructor() {
        this.baseUrl = process.env.API_ENDPOINT || 'http://localhost:3008'
        this.token = ""
        this.axios = axios.create({
            baseURL: this.baseUrl,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`,
                'Customer-Id': 60000215
            }
        })
    }

    async getBulkAnimeData(animeList) {
        const response = await this.axios.get(`/api/anime/bulk/${animeList.join(',')}`)
        return response.data.success && response.data.data ? response.data.data : []
    }

    async getCustomerCollectionData() {
        try {
            const response = await this.axios.get(`/api/collection`)
            return response.data.success && response.data.data ? response.data.data : []
        } catch (error) {
            console.error('Error getting customer collection data:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to get customer collection data',
                data: null
            };
        }
    }

    async getAnimeKeywords(animeId) {
        try {
            const response = await this.axios.get(`/api/anime/${animeId}/searchkeywords`)
            return response.data.success && response.data.data ? response.data.data : []
        } catch (error) {
            console.error('Error getting customer collection data:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to get customer collection data',
                data: null
            };
        }
 
    }

    async listTorrentLink(rssUrl) {
        try {
            const response = await this.axios.post(`/api/downloads/torrent/mikanani`, {rssUrl})
            return response.data.success && response.data.data ? response.data.data : []
        } catch (error) {
            console.error('Error list torrent link data:', error);
        }
    }
    async listDownloadFolder(pathList) {
        console.log("listDownloadFolder: ", JSON.stringify(pathList))
        try {
            const response = await this.axios.post(`/api/downloads/scan`, pathList)
            return response.data.success && response.data.data ? response.data.data : []
        } catch (error) {
            console.error('Error list download folder data:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to get customer collection data',
                data: null
            };
        }
 
    }

    async collectAnime(animeData) {
        try {
            const response = await this.axios.post(`/api/collection/anime/localized/add`, animeData)
            return response.data
        } catch (error) {
            console.error('Error collecting anime:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to collect anime',
                data: null
            };
        }
    }

    async deleteCollectedAnime(animeData) {
        try {
            const response = await this.axios.delete(`/api/collection/anime`, {data: animeData})
            return response.data
        } catch (error) {
            console.error('Error deleting collected anime:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to delete collected anime',
                data: null
            };
        }
    }

    async updateAnimeCollection({animeId, mikananiId, subtitle, addtionalInfo}) {
        let requestBody = [{
            contentType: 2,
            contentId: animeId,
            refId: animeId,
            customerId: 60000215,
            statusType: 66,
            status: subtitle ? 1 : 0,
            context: subtitle ? subtitle : ''
        }, {
            contentType: 2,
            contentId: animeId,
            refId: animeId,
            customerId: 60000215,
            statusType: 67,
            status: mikananiId ? 1 : 0,
            context: mikananiId || '',
        }]
        await this.updateBulkCollectionStatus(requestBody)
        return await this.updateAdditionalAnimeData(animeId, addtionalInfo)
    }
    async updateAdditionalAnimeData(animeId, {tmdbId, tmdbSeasonId, preferredFileName, preferredFolderPath, nsfwFolder, searchKeywords, tmdbEpisodeOffset}) {
        console.log("updateAdditionalAnimeData: ", tmdbId, tmdbSeasonId, preferredFileName, preferredFolderPath, nsfwFolder, searchKeywords, tmdbEpisodeOffset)
        let requestBody = {tmdbId, tmdbSeasonId, preferredFileName, preferredFolderPath, nsfwFolder, searchKeywords, tmdbEpisodeOffset}
        const response = await this.axios.post(`/api/anime/${animeId}/update`, requestBody)   
        return response.data
    }

    async updateCollectionStatus({contentType, contentId, refId, statusType, status, context}) {
        if(!this.validateCollectionStatusObject({contentType, contentId, refId, statusType, status, context})){
            return {
                success: false,
                message: 'Invalid collection status object',
                data: null
            };
        }
        const response = await this.axios.post(`/api/collection/status`, {
            contentType,
            contentId,
            refId,
            statusType,
            status,
            context
        })
        return response.data
    }

    async updateBulkCollectionStatus(collectionStatusList) {
        for(let i in collectionStatusList){
            let collectionStatus = collectionStatusList[i];
            if(!this.validateCollectionStatusObject(collectionStatus)){
                return {
                    success: false,
                    message: 'Invalid collection status object',
                    data: null
                };
            }
        }
        console.log("Bulk update collection status: ", collectionStatusList)
        const response = await this.axios.post(`/api/collection/status/bulk`, collectionStatusList)
        return response.data
    }


    validateCollectionStatusObject(collectionStatusList) {
        if(collectionStatusList.contentType !== 2 && collectionStatusList.contentType !== 7){
            return false;
        }
        if(collectionStatusList.contentId && collectionStatusList.refId && collectionStatusList.statusType){
            return true;
        }
        return false
    }
}

const httpClient = new HTTPClient();
export default httpClient;
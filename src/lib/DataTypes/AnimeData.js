import httpClient from '../HTTPClient.js';
import keywordHelper from '../helpers/keywordHelper.js';
import AnimeEPManager from '../DataManagers/AnimeEPManager.js';
import CollectionManager from '../DataManagers/CollectionManager.js';

class AnimeData {
    constructor(anime = {}) {
        this.id = anime.id ? String(anime.id) : '';
        this.workId = anime.workId || null;
        this.name = anime.name || '';
        this.origionalName = anime.origionalName || '';
        this.startDate = anime.startDate ? new Date(anime.startDate) : new Date();
        this.totalEps = 0;
        this.imgUrl = anime.imgUrl || '';
        this.lastUpdate = anime.lastUpdate ? new Date(anime.lastUpdate) : new Date();
        this.subtitle = anime.subtitle || '';
        this.downloadUrl = anime.downloadUrl || '';
        this.series = [];
        this.episodesManager = new AnimeEPManager(this.id);
        this.keyword = '';
        this.tmdbId = '';
        this.tmdbSeasonId = 1;
        this.tmdbEpisodeOffset = 0;
        this.mikananiId = '';
        this.externalRefs = [];
        this.externalLinks = {
            bangumi: null,
            tmdb: null,
            mikanani: null,
            mal: null,
            anilist: null,
        };
        this.preferredFileName = '';
        this.preferredFolderPath = '';
        this.nsfwFolder = false;
        this.tmdbOriginalName = '';
        this.rating = 0;
        this.watchStatus = anime.watchStatus || 0;
        this.interested = anime.interested || false;
        this.initinalized = false;

        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();
    }

    initFromRemoteCollectionData(remoteData) {
        this.id = String(remoteData.contentId);
        this.interested = remoteData.interested;
        if (remoteData.subtitle) {
            this.subtitle = remoteData.subtitle;
        }
        this.watchStatus = remoteData.watchStatus || 0;
        this.lastUpdate = remoteData.lastUpdate ? new Date(remoteData.lastUpdate) : new Date();
        this.episodesManager.setSavedEpRawData(remoteData.ep);
        this.episodesManager.setAnimeId(this.id);
    }

    initAnimeFromFormData(formData) {
        if (formData.aksSubjectId) {
            this.id = String(formData.aksSubjectId);
        }
        this.downloadUrl = formData.downloadUrl || '';
        const parsedMikanani = keywordHelper.getMikananiIdFromUrl(this.downloadUrl);
        if (parsedMikanani) {
            this.mikananiId = parsedMikanani;
        }
        this.subtitle = formData.subtitle || '';
        this.tmdbId = formData.tmdbId || '';
        this.tmdbSeasonId = formData.tmdbSeasonId ?? 1;
        this.tmdbEpisodeOffset = formData.tmdbEpisodeOffset ?? 0;
        this.preferredFileName = formData.preferredFileName || '';
        this.preferredFolderPath = formData.preferredFolderPath || '';
        this.nsfwFolder = Boolean(formData.nsfwFolder);
    }

    initFromRemoteAnimeData(remoteData) {
        this.id = String(remoteData.id || remoteData.aksSubjectId || this.id);
        this.workId = remoteData.workId || null;
        this.format = remoteData.format || this.format || 'OTHER';
        this.name = remoteData.localizedName || remoteData.displayName || '';
        this.origionalName = remoteData.originalName || '';
        this.externalRefs = Array.isArray(remoteData.externalRefs) ? remoteData.externalRefs : [];
        this.externalLinks = {
            bangumi: remoteData.externalLinks?.bangumi || null,
            tmdb: remoteData.externalLinks?.tmdb || null,
            mikanani: remoteData.externalLinks?.mikanani || null,
            mal: remoteData.externalLinks?.mal || null,
            anilist: remoteData.externalLinks?.anilist || null,
        };
        this.tmdbId = remoteData.tmdbId ? String(remoteData.tmdbId) : '';
        this.tmdbSeasonId = remoteData.tmdbSeasonId ?? 1;
        this.tmdbEpisodeOffset = remoteData.tmdbEpisodeOffset ?? 0;
        this.mikananiId = remoteData.mikananiId ? String(remoteData.mikananiId) : '';
        if (this.externalLinks.mikanani) {
            this.downloadUrl = this.externalLinks.mikanani;
        } else if (this.mikananiId) {
            this.downloadUrl = `https://mikanani.me/Home/Bangumi/${this.mikananiId}`;
        }
        this.preferredFileName = remoteData.preferredFileName || '';
        this.preferredFolderPath = remoteData.preferredFolderPath || '';
        this.nsfwFolder = Boolean(remoteData.nsfwFolder);
        if (remoteData.preferredSubtitle !== undefined) {
            this.subtitle = remoteData.preferredSubtitle || '';
        } else if (remoteData.subtitle !== undefined) {
            this.subtitle = remoteData.subtitle || '';
        }
        this.tmdbOriginalName = remoteData.tmdbOriginalName || '';
        this.startDate = remoteData.date ? new Date(remoteData.date) : (remoteData.airDate ? new Date(remoteData.airDate) : new Date());
        this.totalEps = parseInt(remoteData.totalEpisodes, 10) || 0;
        this.imgUrl = remoteData.images || '';
        this.rating = remoteData.score || 0;

        this.initinalized = true;
        this.episodesManager.setAnimeId(this.id);
        this.episodesManager.setRemoteEpRawData(remoteData.episodes || []);
        this.episodesManager.processAnimeRemoteEpData();

        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();
    }

    async updateWatchStatus() {
        if (this.hasFinishedAir()) {
            switch (this.watchStatus) {
                case 0: this.watchStatus = 1; break;
                case 1: this.watchStatus = 3; break;
                case 3: this.watchStatus = -1; break;
                case -1: this.watchStatus = 0; break;
                default: this.watchStatus = 0; break;
            }
        } else {
            switch (this.watchStatus) {
                case 0: this.watchStatus = 2; break;
                case 1: this.watchStatus = -1; break;
                case 2: this.watchStatus = 3; break;
                case 3: this.watchStatus = -1; break;
                case -1: this.watchStatus = 0; break;
                default: this.watchStatus = 0; break;
            }
        }

        const collectionManager = new CollectionManager();
        collectionManager.buildUpdateAnimeWatchStatusCollectionItem(this.id, this.watchStatus);
        await collectionManager.updateRemoteCollectionStatus();
    }

    getDisplayName() {
        return this.name ? this.name : this.origionalName;
    }

    getRating() {
        return this.rating ? Number(this.rating).toFixed(1) : 'N/A';
    }

    hasTmdbReference() {
        return Boolean(this.tmdbId && String(this.tmdbId).trim());
    }

    getTmdbUrl(tmdbId) {
        if (tmdbId && String(tmdbId) !== String(this.tmdbId)) {
            return `https://www.themoviedb.org/tv/${tmdbId}`;
        }
        if (this.externalLinks?.tmdb) return this.externalLinks.tmdb;
        return this.tmdbId ? `https://www.themoviedb.org/tv/${this.tmdbId}` : '';
    }

    getBangumiUrl() {
        return this.externalLinks?.bangumi || null;
    }

    getMikananiUrl() {
        return this.externalLinks?.mikanani || this.downloadUrl || null;
    }

    getWatchStatusText() {
        switch (this.watchStatus) {
            case 0: return 'Not Watched';
            case 1: return 'Watched';
            case 2: return 'Following';
            case 3: return this.hasFinishedAir() ? 'Watching' : 'Waiting';
            case -1: return 'Withdrawn';
            default: return 'Not watched';
        }
    }

    getWatchStatusColor() {
        switch (this.watchStatus) {
            case 0: return 'outline-secondary';
            case 1: return 'success';
            case 2: return 'primary';
            case 3: return this.hasFinishedAir() ? 'primary' : 'outline-primary';
            case -1: return 'secondary';
            default: return 'primary';
        }
    }

    async fetchAnimeKeywords() {
        return await httpClient.getAnimeKeywords(this.id);
    }

    processAnimeExternalDbData() {
        if (this.name || this.origionalName) {
            this.keyword = keywordHelper.getKeywordFromName(this.getDisplayName());
        }
        if (!this.mikananiId && this.downloadUrl) {
            this.mikananiId = keywordHelper.getMikananiIdFromUrl(this.downloadUrl) || '';
        }
    }

    processAnimeSeriesData() {
        const series = [];
        const crossSeason = Math.max(0, (this.getTotalEpisodes() - 4) / 13);
        for (let i = 0; i < crossSeason; i++) {
            const date = new Date(this.startDate);
            date.setMonth(date.getMonth() + 3 * i);
            series.push(this.getSeriesDateYear(date.getFullYear(), date.getMonth()));
        }
        series.reverse();
        this.series = series;
    }

    getTotalEpisodes() {
        return this.episodesManager.getTotalEpisodes();
    }

    getSeriesDateYear(year, month) {
        const series = { year: parseInt(year, 10), month: parseInt(month, 10) };
        switch (series.month) {
            case 0:
            case 1: series.month = 1; break;
            case 11:
                series.year += 1;
                series.month = 1;
                break;
            case 2:
            case 3:
            case 4: series.month = 4; break;
            case 5:
            case 6:
            case 7: series.month = 7; break;
            case 8:
            case 9:
            case 10: series.month = 10; break;
            default: break;
        }
        return series;
    }

    async updateEpStatus(episodeId, status, remoteUpdate = true) {
        const updatedStatus = this.episodesManager.updateAnimeEpStatusByEpisodeId(String(episodeId), status);
        if (remoteUpdate && updatedStatus !== false) {
            const collectionManager = new CollectionManager();
            collectionManager.buildEpisodeDownloadCollectionItemByStatus(this.id, String(episodeId), updatedStatus);
            await collectionManager.updateRemoteCollectionStatus();
        }
    }

    async updateInterestStatus() {
        this.interested = !this.interested;
        this.lastUpdate = new Date();
        const collectionManager = new CollectionManager();
        collectionManager.buildUpdateAnimeInterestCollectionItem(this.id, this.interested);
        await collectionManager.updateRemoteCollectionStatus();
    }

    hasSeriesFilterItem(filterArray = []) {
        const seriesString = this.series.map((item) => `${item.year}-${item.month}`);
        for (const f of filterArray) {
            for (const s of seriesString) {
                if (f === s) return true;
            }
        }
        return false;
    }

    hasFinishedAir() {
        const endAirDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * (this.getTotalEpisodes() + 1));
        return Date.now() > endAirDate;
    }

    getUpdateDateNumber() {
        return new Date(this.startDate || new Date()).getDay();
    }

    isCompleted() {
        return this.episodesManager.isCompleted();
    }

    exportNewAnimeFormData() {
        return {
            aksSubjectId: this.id,
            mikananiId: this.mikananiId,
            subtitle: this.subtitle,
        };
    }

    exportSaveData() {
        const saveData = {
            id: this.id,
            name: this.name,
            startDate: this.startDate.getTime(),
            imgUrl: this.imgUrl,
            lastUpdate: this.lastUpdate.getTime(),
            subtitle: this.subtitle,
            downloadUrl: this.downloadUrl,
            ws: this.watchStatus,
            interst: this.interested,
            ep: {},
        };
        this.savedData = saveData;
        return saveData;
    }
}

export default AnimeData;

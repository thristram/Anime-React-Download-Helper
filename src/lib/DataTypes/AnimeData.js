import uniqueIdHelper from '../helpers/uniqueIdHelper.js';
import httpClient from '../HTTPClient.js';
import keywordHelper from '../helpers/keywordHelper.js';
import AnimeEPManager from '../DataManagers/AnimeEPManager.js';
import CollectionManager from '../DataManagers/CollectionManager.js';

class AnimeData {
    constructor(anime = {}) {
        this.id = anime.id || crypto.randomUUID().substring(0, 8);
        this.name = anime.name || ''
        this.origionalName = anime.origionalName || ''
        this.startDate = new Date(anime.startDate) || new Date()
        this.totalEps = 0
        this.imgUrl = anime.imgUrl || ''
        this.lastUpdate = new Date(anime.lastUpdate) || new Date()
        this.subtitle = anime.subtitle || ''
        this.downloadUrl = anime.downloadUrl || ''
        this.series = []
        this.episodesManager = new AnimeEPManager(this.id);
        this.keyword = ""
        this.bgmId = ""
        this.tmdbId = ""
        this.tmdbSeasonId = 1
        this.tmdbEpisodeOffset = 0
        this.preferredFileName = ''
        this.preferredFolderPath = ''
        this.nsfwFolder = false
        this.tmdbOriginalName = ''
        this.rating = 0
        this.watchStatus = anime.watchStatus || 0; // 0: Not watched, 1: Completed, 2: Watching Every Week, 3: Watching but wait until the end, -1: Withdrawn
        this.interested = anime.interested || false;
        this.initinalized = false;

        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();
    }
    initFromRemoteCollectionData(remoteData){
        this.id = remoteData.contentId
        this.interested = remoteData.interested
        this.subtitle = remoteData.subtitle
        this.mikananiId = remoteData.mikananiId
        this.downloadUrl = `https://mikanani.me/Home/Bangumi/${this.mikananiId}`
        this.watchStatus = remoteData.watchStatus || 0;
        this.lastUpdate = new Date(remoteData.lastUpdate) || new Date()
        this.episodesManager.setSavedEpRawData(remoteData.ep);
        this.episodesManager.setAnimeId(this.id);
    }
    /*form data {
            subtitle: formData.subtitle,
            imgUrl: formData.imgUrl,
            downloadUrl: formData.downloadUrl
        };
    */
    initAnimeFromFormData(formData){
        this.bgmId = keywordHelper.getBgmIdFromUrl(formData.imgUrl)
        this.downloadUrl = formData.downloadUrl
        this.mikananiId = keywordHelper.getMikananiIdFromUrl(this.downloadUrl)
        this.subtitle = formData.subtitle
        this.tmdbId = formData.tmdbId
        this.tmdbSeasonId = formData.tmdbSeasonId
        this.tmdbEpisodeOffset = formData.tmdbEpisodeOffset
        this.preferredFileName = formData.preferredFileName
        this.preferredFolderPath = formData.preferredFolderPath
        this.nsfwFolder = formData.nsfwFolder
    }

    initFromRemoteAnimeData(remoteData){
        this.id = remoteData.id
        this.name = remoteData.localizedName
        this.origionalName = remoteData.originalName
        this.bgmId = remoteData.bgmId || ''
        this.tmdbId = (remoteData.tmdbId && parseInt(remoteData.tmdbId) && parseInt(remoteData.tmdbId) > 0) ? parseInt(remoteData.tmdbId) : '' || ''
        this.tmdbSeasonId = remoteData.tmdbSeasonId || 1
        this.tmdbEpisodeOffset = remoteData.tmdbEpisodeOffset || 0
        this.preferredFileName = remoteData.preferredFileName || ''
        this.preferredFolderPath = remoteData.preferredFolderPath || ''
        this.nsfwFolder = remoteData.nsfwFolder || false
        this.tmdbOriginalName = remoteData.tmdbOriginalName || ''
        this.startDate = new Date(remoteData.date) || new Date()
        this.totalEps = parseInt(remoteData.totalEpisodes) || 0
        this.imgUrl = remoteData.images || ''
        this.rating = remoteData.score || 0

        this.initinalized = true;
        this.episodesManager.setAnimeId(this.id);
        this.episodesManager.setRemoteEpRawData(remoteData.episodes);
        this.episodesManager.processAnimeRemoteEpData();


        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();

        

    }


    async updateWatchStatus(){
        if(this.hasFinishedAir()){
            switch(this.watchStatus){
                case 0:
                    this.watchStatus = 1;
                    break;
                case 1:
                    this.watchStatus = 3;
                    break;
                case 3:
                    this.watchStatus = -1;
                    break;    
                case -1:
                    this.watchStatus = 0;
                    break;
                default:
                    this.watchStatus = 0;
                    break;
            }
        } else {
            switch(this.watchStatus){
                case 0:
                    this.watchStatus = 2;
                    break;
                case 1:
                    this.watchStatus = -1;
                    break;    
                case 2:
                    this.watchStatus = 3;
                    break;
                case 3:
                    this.watchStatus = -1;
                    break;    
                case -1:
                    this.watchStatus = 0;
                    break;
            }
        }


        let collectionManager = new CollectionManager()
        collectionManager.buildUpdateAnimeWatchStatusCollectionItem(this.id, this.watchStatus);
        await collectionManager.updateRemoteCollectionStatus();
        
    }

    getDisplayName(){
        return this.name ? this.name : this.origionalName;
    }

    getRating(){
        return this.rating ? this.rating.toFixed(1) : "N/A";
    }

    hasTmdbReference(){
        if(this.keyword){
            return this.tmdbId && parseInt(this.tmdbId) && parseInt(this.tmdbId) > 0;
        }
        return this.tmdbId && parseInt(this.tmdbId) && parseInt(this.tmdbId) > 0;
    }
    getTmdbUrl(tmdbId){
        const tmdbPrefix = "https://www.themoviedb.org/tv/";
        return tmdbId ? `${tmdbPrefix}${tmdbId}` : this.tmdbId ? `${tmdbPrefix}${this.tmdbId}` : '';
    }

    getWatchStatusText(){
        switch(this.watchStatus){
            case 0:
                return "Not Watched";
            case 1:
                return "Watched";
            case 2:
                return "Following";
            case 3:
                if(this.hasFinishedAir()){
                    return "Watching";
                } else {
                    return "Waiting";
                }
            case -1:
                return "Withdrawn";
            default:
                return "Not watched";
        }
    }
    getWatchStatusColor(){
        switch(this.watchStatus){
            case 0:
                return "outline-secondary";
            case 1:
                return "success";
            case 2:
                return "primary";
            case 3:
                if(this.hasFinishedAir()){
                    return "primary";
                } else {
                    return "outline-primary";
                }
            case -1:
                return "secondary";
            default:
                return "primary";
        }
    }

    async fetchAnimeKeywords(){
        const keywords = await httpClient.getAnimeKeywords(this.id)
        console.log(keywords)
        return keywords
    }

    processAnimeExternalDbData(){
        if(this.name){
            this.keyword = keywordHelper.getKeywordFromName(this.getDisplayName())
            // console.log(this.keyword)
        }
        if(this.imgUrl){
            this.bgmId = keywordHelper.getBgmIdFromUrl(this.imgUrl)
        }
        if(this.downloadUrl){
            this.mikananiId = keywordHelper.getMikananiIdFromUrl(this.downloadUrl)
        }
    }
    
    // Series Management
    processAnimeSeriesData() {
        const series = [];
        const crossSeason = Math.max(0, (this.getTotalEpisodes() - 4) / 13);
          
        for (let i = 0; i < crossSeason; i++) {
            const date = new Date(this.startDate);
            date.setMonth(date.getMonth() + 3 * i);
            const seriesRaw = {
                year: new Date(date).getFullYear(),
                month: new Date(date).getMonth(),
            };
            series.push(this.getSeriesDateYear(seriesRaw.year, seriesRaw.month));
        }
          
        series.reverse();
        this.series = series
    }

    getTotalEpisodes(){
        return this.episodesManager.getTotalEpisodes();
    }

    getSeriesDateYear(year, month) {
        let series = {
            year: parseInt(year),
            month: parseInt(month)
        };
          
        switch (parseInt(series.month)) {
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
        }
          
        
          
        return series;
    }

    
    async updateEpStatus(episodeId, status, remoteUpdate = true){
        let updatedStatus = this.episodesManager.updateAnimeEpStatusByEpisodeId(episodeId, status);
        if(remoteUpdate && updatedStatus !== false){
            const collectionManager = new CollectionManager()
            collectionManager.buildEpisodeDownloadCollectionItemByStatus(this.id, episodeId, updatedStatus);
            await collectionManager.updateRemoteCollectionStatus();
        }
    }
    async updateInterestStatus(){
        this.interested = !this.interested;
        this.lastUpdate = new Date()
        let collectionManager = new CollectionManager()
        collectionManager.buildUpdateAnimeInterestCollectionItem(this.id, this.interested);
        await collectionManager.updateRemoteCollectionStatus();

    }
    hasSeriesFilterItem(filterArray = []){
        let seriesString = this.series.map(item => `${item.year}-${item.month}`);
        for(let i in filterArray){
            for(let j in seriesString){
                if(filterArray[i] === seriesString[j]){
                    return true;
                }
            }
        }
        return false;
    }

    hasFinishedAir(){
        const endAirDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * (this.getTotalEpisodes() + 1));
        const currentDate = new Date();
        return currentDate > endAirDate;
    }
    getUpdateDateNumber() {
        return new Date(this.startDate || new Date()).getDay();
    }
    isCompleted(){
        return this.episodesManager.isCompleted();
    }
    
    exportNewAnimeFormData() {
        return {
            bgmId: this.bgmId,
            mikananiId: this.mikananiId,
            subtitle: this.subtitle,
        }
    }
    exportSaveData() {
        const saveData = {
            name: this.name,
            startDate: this.startDate.getTime(),
            imgUrl: this.imgUrl,
            lastUpdate: this.lastUpdate.getTime(),
            subtitle: this.subtitle,
            downloadUrl: this.downloadUrl,
            ws: this.watchStatus,
            interst: this.interested,
            bgmId: this.bgmId,
            ep: {},
            
        }
        
        this.savedData = saveData

        return saveData
    }



}

export default AnimeData;
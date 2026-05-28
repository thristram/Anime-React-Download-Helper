import uniqueIdHelper from './helpers/uniqueIdHelper.js';
import httpClient from './HTTPClient.js';
import keywordHelper from './helpers/keywordHelper.js';
import AnimeEPManager from './AnimeEPManager.js';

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
        
        this.lastUpdate = new Date()
        await httpClient.updateCollectionStatus({
            contentType: 2,
            contentId: this.id,
            refId: this.id,
            statusType: 50,
            status: this.watchStatus,
            context: '',
        });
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
        this.lastUpdate = new Date()
        if(remoteUpdate && updatedStatus !== false){
            await httpClient.updateCollectionStatus({
                contentType: 7,
                contentId: parseInt(episodeId),
                refId: this.id,
                statusType: 51,
                status: updatedStatus,
                context: '',
            });
        }
    }
    async updateInterestStatus(){
        this.interested = !this.interested;
        this.lastUpdate = new Date()
        await httpClient.updateCollectionStatus({
            contentType: 2,
            contentId: this.id,
            refId: this.id,
            statusType: 3,
            status: this.interested ? 1 : 0,
            context: '',
        });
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
    exportRemoteData() {
        let remoteData = []
        // Type 2: Anime Collected
        remoteData.push({
            contentType: 2,
            contentId: this.id,
            refId: this.id,
            customerId: 60000215,
            statusType: 65,
            status: 1,
            context: '',
            date: this.lastUpdate,
        })
        // Type 3: Anime Interested
        remoteData.push({
            contentType: 2,
            contentId: this.id,
            refId: this.id,
            customerId: 60000215,
            statusType: 3,
            status: this.interested ? 1 : 0,
            context: '',
            date: this.lastUpdate,
        })
        // Type 66: Anime Subtitle
        remoteData.push({
            contentType: 2,
            contentId: this.id,
            refId: this.id,
            customerId: 60000215,
            statusType: 66,
            status: this.subtitle ? 1 : 0,
            context: this.subtitle ? this.subtitle : '',
            date: this.lastUpdate,
        })
        // Type 67: Anime Mikanani Id
        remoteData.push({
            contentType: 2,
            contentId: this.id,
            refId: this.id,
            customerId: 60000215,
            statusType: 67,
            status: this.mikananiId ? 1 : 0,
            context: this.mikananiId || '',
            date: this.lastUpdate,
        })

        // Type 50: Anime Watch Status
        remoteData.push({
            contentType: 2,
            contentId: this.id,
            refId: this.id,
            customerId: 60000215,
            statusType: 50,
            status: this.watchStatus,
            context: '',
            date: this.lastUpdate,
        })
        return remoteData;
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
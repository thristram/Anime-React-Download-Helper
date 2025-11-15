import uniqueIdHelper from './helpers/uniqueIdHelper.js';
import httpClient from './HTTPClient.js';
import keywordHelper from './helpers/keywordHelper.js';

class AnimeData {
    constructor(anime = {}) {
        this.id = anime.id || crypto.randomUUID().substring(0, 8);
        this.name = anime.name || ''
        this.origionalName = anime.origionalName || ''
        this.startDate = new Date(anime.startDate) || new Date()
        this.totalEps = parseInt(anime.totalEps) || 0
        this.imgUrl = anime.imgUrl || ''
        this.lastUpdate = new Date(anime.lastUpdate) || new Date()
        this.subtitle = anime.subtitle || ''
        this.downloadUrl = anime.downloadUrl || ''
        this.epsOffset = parseInt(anime.epsOffset) || 0
        this.series = []
        this.ep = anime.ep || {}
        this.completedEps = 0
        this.completed = false;
        this.keyward = ""
        this.bgmId = ""
        this.watchStatus = anime.watchStatus || 0; // 0: Not watched, 1: Completed, 2: Watching Every Week, 3: Watching but wait until the end, -1: Withdrawn
        this.interested = anime.interested || false;
        this.initinalized = false;


        this.remoteEpRawData = {};
        this.savedEpRawData = {};

        
        this.processAnimeEpData(anime.ep)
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
        this.savedEpRawData = remoteData.ep;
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
    }
    initFromSaveData(saveData){
        this.savedData = saveData
        this.id = saveData.id
        this.name = saveData.name
        this.bgmId = saveData.bgmId || ''
        this.id = uniqueIdHelper.generateNumericIdBaseOnId(this.bgmId)
        this.startDate = new Date(saveData.startDate) || new Date()
        this.totalEps = parseInt(saveData.totalEps) || 0
        this.imgUrl = saveData.imgUrl || ''
        this.lastUpdate = new Date(saveData.lastUpdate) || new Date()
        this.subtitle = saveData.subtitle || ''
        this.downloadUrl = saveData.downloadUrl || ''
        this.epsOffset = parseInt(saveData.epsOffset) || 0
        this.watchStatus = saveData.ws || 0;
        this.interested = saveData.interst|| false;
        this.initinalized = true;
        this.processAnimeEpData(saveData.ep)
        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();
        this.exportSaveData()
    }

    initFromRemoteAnimeData(remoteData){
        this.id = remoteData.id
        this.name = remoteData.localizedName
        this.origionalName = remoteData.originalName
        this.bgmId = remoteData.bgmId || ''
        this.startDate = new Date(remoteData.date) || new Date()
        this.totalEps = parseInt(remoteData.totalEpisodes) || 0
        this.imgUrl = remoteData.images || ''

        this.initinalized = true;
        this.remoteEpRawData = remoteData.episodes;

        this.processAnimeRemoteEpData();
        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();

    }

    updateAnimeData(animeData = {}){
        this.name = animeData.name
        this.startDate = new Date(animeData.startDate) || new Date()
        this.totalEps = parseInt(animeData.totalEps) || 0
        this.imgUrl = animeData.imgUrl || ''
        this.lastUpdate = new Date()
        this.subtitle = animeData.subtitle || ''
        this.downloadUrl = animeData.downloadUrl || ''
        this.epsOffset = parseInt(animeData.epsOffset) || 0
        this.exportSaveData()

        let epData = structuredClone(this.savedData.ep);
        this.processAnimeEpData(epData)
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
    processAnimeRemoteEpData(){

        let totalEps = 0;
        for(let i in this.remoteEpRawData){
            let remoteEpItem = this.remoteEpRawData[i];
            if(Number.isInteger(remoteEpItem.sort)){
                let epIndex = remoteEpItem.id + "";
                let epItem = {
                    id: remoteEpItem.id,
                    name: remoteEpItem.localizedName ?? remoteEpItem.name,
                    sort: remoteEpItem.sort,
                    airDate: new Date(remoteEpItem.airdate),
                    duration: remoteEpItem.duration,
                    availableDate: new Date(remoteEpItem.airdate).setDate(new Date(remoteEpItem.airDate).getDate() + 1),
                    baseStatus: 0,
                    buttonStyle: ""
                };
                epItem.status = (this.savedEpRawData && this.savedEpRawData[epIndex]) ? parseInt(this.savedEpRawData[epIndex].status) : 0;
                if(epItem.status === 1){
                    this.completedEps++;
                }

                const currentDate = new Date();
                if (currentDate.getTime() <= epItem.airDate) {
                    epItem.baseStatus = 0;
                } else if (currentDate.getTime() <= epItem.availableDate) {
                    epItem.baseStatus = 2;
                } else {
                    epItem.baseStatus = 3;
                }

                this.ep[remoteEpItem.id] = epItem;
                totalEps++;
            }
            
            
        }
        this.totalEps = totalEps;
        if (this.completedEps === this.totalEps) {
            this.completed = true
        } else {
            this.completed = false
        }
    }
    processAnimeEpData(epData = {}){
        // Process episodes
        this.ep = {}
        for (let j = 0; j < this.totalEps; j++) {
            const epName = (j + 1).toString();
  
            const airDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * j);
            const availableDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * j + 1);
            
            this.ep[epName] = {
              id: epName,
              name: (epData[epName] && epData[epName].name) ? epData[epName].name : (parseInt(epName) + (this.epsOffset ? this.epsOffset - 1 : 0)).toString(),
              airDate,
              availableDate,
              status: epData[epName] ? parseInt(epData[epName].status) : 0,
              baseStatus: 0,
              buttonStyle: ""
            };
    
            if (this.ep[epName].status === 1) {
                this.completedEps++;
              }
    
            const currentDate = new Date();
            if (currentDate.getTime() <= this.ep[epName].airDate) {
              this.ep[epName].baseStatus = 0;
            } else if (currentDate.getTime() <= this.ep[epName].availableDate) {
              this.ep[epName].baseStatus = 2;
            } else {
              this.ep[epName].baseStatus = 3;
            }
    
        }
    
        if (this.completedEps === this.totalEps) {
            this.completed = true
        } else {
            this.completed = false
        }
    }

    processAnimeExternalDbData(){
        if(this.name){
            this.keyward = keywordHelper.getKeywardFromName(this.name)
            // console.log(this.keyward)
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
        const crossSeason = Math.max(0, (this.totalEps - 4) / 13);
          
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

    
    async updateEpStatus(episode, status, remoteUpdate = true){
        this.ep[episode].status = status;
        this.lastUpdate = new Date()
        if(remoteUpdate){
            await httpClient.updateCollectionStatus({
                contentType: 7,
                contentId: parseInt(episode),
                refId: this.id,
                statusType: 51,
                status: status,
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
        const endAirDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * (this.totalEps + 1));
        const currentDate = new Date();
        return currentDate > endAirDate;
    }
    exportRemoteEpData() {
        let remoteEpData = []
        try{
            for(let i in this.ep){
                let epItem = this.ep[i];
                // Type 51: Anime Episode Status
                if(this.ep[i].status){
                    remoteEpData.push({
                        contentType: 7,
                        contentId: epItem.id,
                        refId: this.id,
                        customerId: 60000215,
                        statusType: 51,
                        status: this.ep[i].status,
                        context: '',
                        date: this.lastUpdate,
                    })
                }
                
            }
        } catch (error) {
            console.error('Error exporting remote EP data:', this.name);
            return 0;
        }
        return remoteEpData;
        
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
            totalEps: this.totalEps,
            imgUrl: this.imgUrl,
            lastUpdate: this.lastUpdate.getTime(),
            subtitle: this.subtitle,
            downloadUrl: this.downloadUrl,
            epsOffset: this.epsOffset,
            ws: this.watchStatus,
            interst: this.interested,
            bgmId: this.bgmId,
            ep: {},
            
        }
        for(let i in this.ep){
            if(this.ep[i].status){
                saveData.ep[i] = {status: this.ep[i].status};
            }
        }
        this.savedData = saveData

        return saveData
    }



}

export default AnimeData;
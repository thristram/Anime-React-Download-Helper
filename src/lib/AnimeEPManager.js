import AnimeEPData from './AnimeEPData.js';

class AnimeEPManager {
    constructor(animeId) {
        this.animeId = animeId || ""
        this.ep = {}
        this.remoteEpRawData = {}
        this.savedEpRawData = {}
        this.totalEps = 0;
        this.completedEps = 0;
        this.completed = false;

        this.sortedList = {};
    }

    // Setter Methods
    setRemoteEpRawData(remoteEpRawData){
        this.remoteEpRawData = remoteEpRawData;
    }

    setSavedEpRawData(savedEpRawData){
        this.savedEpRawData = savedEpRawData;
    }

    setAnimeId(animeId){
        this.animeId = animeId;
    }

    setEpData(ep){
        this.ep[ep.id] = ep;
    }
    // Getter Methods

    getEpById(id){
        return this.ep[id] || null;
    }

    getTotalEpisodes(){
        return this.totalEps;
    }
    getEpCountByType(type){
        return this.getSortedEpDataByType(type).length;
    }

    getSortedEpDataByType(type = 0){
        return this.sortedList[type + ""] ? this.sortedList[type + ""] : [];
    }

    hasEpType(type){
        return this.sortedList[type + ""] ? true : false;
    }

    isCompleted(){
        return this.completed;
    }

    getSortedEpData(type = 0){
        let list = [];
        if(!this.hasEpType(type)){
            return list;
        }
        let sortedEpData = this.getSortedEpDataByType(type);
        for(let i in sortedEpData){
            list.push(this.getEpById(sortedEpData[i]));
        }
        return list;
    }

    getEPTypes(){
        return Object.keys(this.sortedList).map(key => parseInt(key));
    }
    getEPTypeName(type){
        switch(type){
            case 0:
                return "EP";
            case 1:
                return "SP";
            case 2:
                return "OP";
            case 3:
                return "ED";
            case 4:
                return "PV";
            case 5:
                return "MAD";              
            default:
                return "Other";
        }
    }

    exportRemoteEpCollectionStatusListByEpisodeIds(episodeIds){
        let collectionStatusList = [];
        for(let i in episodeIds){
            let episode = this.getEpById(episodeIds[i]);
            collectionStatusList.push(episode.exportDownloadStatus(this.animeId));
        }
        return collectionStatusList;
    }

    // Update Methods
    
    updateAnimeEpStatusByEpisodeId(episodeId, status) {
        let episode = this.getEpById(episodeId);
        if(!episode){
            return false;
        }
        return episode.updateDownloadStatus(status);
    }

    updateAllRemainingEpStatusToCompleted() {
        let affectedEpIds = [];
        let epList = this.getSortedEpData(0);
        for(let i in epList){
            let episode = epList[i];
            if(!episode.isDownloaded()){
                console.log("bulkUpdateAnimeEPStatus: " + this.animeId + "-" + episode.id);
                affectedEpIds.push(episode.id);
                episode.updateDownloadStatus(1);
            }
        }
        return this.exportRemoteEpCollectionStatusListByEpisodeIds(affectedEpIds);
    }
    
    // Internal Methods

    processAnimeRemoteEpData(){
        let episodeIdList = {};
        let totalEps = 0;
        for(let i in this.remoteEpRawData){
            let remoteEpItem = this.remoteEpRawData[i];
            let epIndex = remoteEpItem.id + "";
            let epType = remoteEpItem.type + "";
            let epItem = new AnimeEPData()
            epItem.initFromRemoteEpData(remoteEpItem);
            epItem.status = (this.savedEpRawData && this.savedEpRawData[epIndex]) ? parseInt(this.savedEpRawData[epIndex].status) : 0;
            this.setEpData(epItem);

            if(episodeIdList.hasOwnProperty(epType) && Array.isArray(episodeIdList[epType])){
                episodeIdList[epType].push(remoteEpItem.id);
            } else {
                episodeIdList[epType] = [remoteEpItem.id];
            }

            if(epItem.type === 0){
                if(epItem.status === 1){
                    this.completedEps++;
                }
                totalEps++;
            }
        }
        this.totalEps = totalEps;
        this.completed = (this.completedEps === this.totalEps);
        for(let epType in episodeIdList){
            this.sortedList[epType] = episodeIdList[epType].sort((a, b) => parseInt(this.getEpById(a).sort) - parseInt(this.getEpById(b).sort));
            for(let i in this.sortedList[epType]){
                let epId = this.sortedList[epType][i];
                let ep = this.getEpById(epId);
                ep.setSortId(parseInt(i)+1)
            }
        }


    }


}

export default AnimeEPManager;
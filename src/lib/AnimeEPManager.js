import AnimeEPData from './AnimeEPData.js';

class AnimeEPManager {
    constructor() {
        this.animeId = ""
        this.ep = {}
        this.sp = {}
        this.remoteEpRawData = {}
        this.savedEpRawData = {}
        this.totalEps = 0;
        this.completedEps = 0;
        this.completed = false;

        this.sortedList = [];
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
        if(ep.type === 0){
            this.ep[ep.id] = ep;
        } else if(ep.type === 1){
            this.sp[ep.id] = ep;
        }
    }

    // Getter Methods

    getEpById(id){
        return this.ep[id] ? this.ep[id] : this.sp[id];
    }

    getTotalEpisodes(){
        return this.totalEps;
    }
    getEpCountByType(type){
        return type === 0 ? Object.keys(this.ep).length : Object.keys(this.sp).length;
    }

    isCompleted(){
        return this.completed;
    }

    getSortedEpData(type = 0){
        let list = [];
        if(type === 0){
            for(let i in this.sortedList){
                list.push(this.getEpById(this.sortedList[i]));
            }
        } else if(type === 1){
            return Object.values(this.sp).sort((a, b) => parseInt(a.sort) - parseInt(b.sort));
        }
        return list;
    }

    getEPTypes(){
        let list = [0];
        if(Object.keys(this.sp).length > 0){
            list.push(1);
        }
        return list;
    }
    getEPTypeName(type){
        switch(type){
            case 0:
                return "EP";
            case 1:
                return "SP";
            default:
                return "EP";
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
        for(let i in this.ep){
            let episode = this.ep[i];
            if(!episode.isDownloaded()){
                console.log("bulkUpdateAnimeEPStatus: " + this.animeId + "-" + episode.id);
                affectedEpIds.push(episode.id);
                episode.setDownloadStatus(1);
            }
        }
        return this.exportRemoteEpCollectionStatusListByEpisodeIds(affectedEpIds);
    }
    
    // Internal Methods

    processAnimeRemoteEpData(){
        let episodeIdList = [];
        let totalEps = 0;
        for(let i in this.remoteEpRawData){
            let remoteEpItem = this.remoteEpRawData[i];
            let epIndex = remoteEpItem.id + "";
            let epItem = new AnimeEPData()
            epItem.initFromRemoteEpData(remoteEpItem);
            epItem.status = (this.savedEpRawData && this.savedEpRawData[epIndex]) ? parseInt(this.savedEpRawData[epIndex].status) : 0;
            this.setEpData(epItem);
            if(epItem.type === 0){
                if(epItem.status === 1){
                    this.completedEps++;
                }
                totalEps++;
                episodeIdList.push(epIndex);
            }
        }
        this.totalEps = totalEps;
        this.completed = (this.completedEps === this.totalEps);
        this.sortedList = episodeIdList.sort((a, b) => parseInt(this.getEpById(a).sort) - parseInt(this.getEpById(b).sort));

    }


}

export default AnimeEPManager;
import AnimeEPData from './AnimeEPData.js';

class AnimeEPManager {
    constructor() {
        this.animeId = ""
        this.ep = {}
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

    // Getter Methods

    getEpById(id){
        return this.ep[id];
    }

    getTotalEpisodes(){
        return this.totalEps;
    }

    isCompleted(){
        return this.completed;
    }

    getSortedEpData(){
        let list = [];
        for(let i in this.sortedList){
            list.push(this.getEpById(this.sortedList[i]));
        }
        return list;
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
            if(Number.isInteger(remoteEpItem.sort)){
                let epIndex = remoteEpItem.id + "";
                let epItem = new AnimeEPData()
                epItem.initFromRemoteEpData(remoteEpItem);
                epItem.status = (this.savedEpRawData && this.savedEpRawData[epIndex]) ? parseInt(this.savedEpRawData[epIndex].status) : 0;
                if(epItem.status === 1){
                    this.completedEps++;
                }
                this.ep[epItem.id] = epItem;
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
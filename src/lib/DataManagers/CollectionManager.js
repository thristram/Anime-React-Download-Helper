import httpClient from '../HTTPClient.js';
import CollectionItem from '../DataTypes/CollectionItem.js';

class CollectionManager {
    constructor() {
        this.collectionList = [];
    }

    buildEpisodeDownloadCollectionItemByStatus(animeId, episodeId, status){
        const collectionItem = new CollectionItem(
            7, 
            episodeId, 
            animeId, 
            51, 
            status
        );
        this.collectionList.push(collectionItem);
        return collectionItem
    }

    buildEpisodeDownloadCollectionItem(animeId, episodeId, downloaded, isPreferred){
        const status = downloaded ? (isPreferred ? 1 : 4) : 0;
        const collectionItem = new CollectionItem(
            7, 
            episodeId, 
            animeId, 
            51, 
            status
        );
        this.collectionList.push(collectionItem);
        return collectionItem
        
    }

    buildUpdateAnimeInterestCollectionItem(animeId, interested){
        const collectionItem = new CollectionItem(
            2, 
            animeId, 
            animeId, 
            3, 
            interested ? 1 : 0
        );
        this.collectionList.push(collectionItem);
        return collectionItem;
    }

    buildUpdateAnimeWatchStatusCollectionItem(animeId, watchStatus){
        const collectionItem = new CollectionItem(
            2, 
            animeId, 
            animeId, 
            50, 
            watchStatus
        );
        this.collectionList.push(collectionItem);
        return collectionItem;
    }

    exportCollectionList(){
        return this.collectionList.map(item => item.buildJSON());
    }

    async updateRemoteCollectionStatus(){
        return await httpClient.updateBulkCollectionStatus(this.exportCollectionList());
    }
    
}

export default CollectionManager;
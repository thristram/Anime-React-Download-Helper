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

    buildUpdateAnimeSubtitleCollectionItem(animeId, subtitle){
        
        const collectionItem = new CollectionItem(
            2,
            animeId, 
            animeId, 
            66, 
            subtitle ? 1 : 0, 
            subtitle ? subtitle : '',
        );
        this.collectionList.push(collectionItem);
        return collectionItem;
    }
    
    buildUpdateAnimeMikananiIdCollectionItem(animeId, mikananiId){
        const collectionItem = new CollectionItem(
            2,
            animeId, 
            animeId, 
            67, 
            mikananiId ? 1 : 0, 
            mikananiId ? mikananiId : '',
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



    test(){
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
    }


    exportCollectionList(){
        return this.collectionList.map(item => item.buildJSON());
    }

    async updateRemoteCollectionStatus(){
        return await httpClient.updateBulkCollectionStatus(this.exportCollectionList());
    }
    
}

export default CollectionManager;
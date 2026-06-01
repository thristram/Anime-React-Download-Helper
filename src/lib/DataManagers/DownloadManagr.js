import httpClient from '../HTTPClient';
import AnimeDownloadFile from '../DataTypes/AnimeDownloadFile';
import CollectionManager from '../DataManagers/CollectionManager.js';

class DownloadManager {
    constructor() {
        this.sourcePath =  "/Volumes/Data/Incoming/incoming"
        this.remotePath = "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring"
        this.remoteIncomingPath = "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/incoming"
        this.storagePath = "/Volumes/SeattleMedia/Anime/TV版"
        this.archivePath = "/Volumes/Data/新新番"
        this.storageNSFWPath = "/Volumes/SeattleMedia/Inside"
        this.remoteTempPath = "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/temp"
        this.archiveTempPath = "/Volumes/Data/Incoming/temp"

        this.rawData = {}
        this.fileList = []
        this.fileMap = {}

        this.commandList = []
    }

    async relistDownloadFolder(){
        console.log("relistDownloadFolder: ", this.sourcePath, this.remotePath, this.remoteIncomingPath, this.storagePath, this.archivePath, this.storageNSFWPath)
        this.rawData = await httpClient.listDownloadFolder({
            sourcePath: this.sourcePath, 
            remotePath: this.remotePath, 
            remoteIncomingPath: this.remoteIncomingPath,
            storagePath: this.storagePath, 
            archivePath: this.archivePath, 
            storageNSFWPath: this.storageNSFWPath,
            remoteTempPath: this.remoteTempPath,
            archiveTempPath: this.archiveTempPath

            
        })
        if(this.rawData.files){
            for(let key in this.rawData.files){
                let fileId = this.rawData.files[key].id
                let fileData = new AnimeDownloadFile(fileId)
                fileData.initFromRemoteData(this.rawData.files[key])
                this.fileList.push(fileId)
                
                this.fileMap[fileId] = fileData
            }
        }
        console.log("fileData: ", this.fileList)
        this.getDownloadCommends()

    }
    getDownloadCommends(){
        let commands = []
        for(let fileId in this.fileMap){
            const fileData = this.fileMap[fileId]
            for(let task of fileData.tasks){
                commands.push(task.command)
            }
        }
        this.commandList = commands
    }
    generateDownloadCommands(){
        
        return this.commandList.join(";")
    }

    getFileById(fileId){
        return this.fileMap[fileId]
    }

    async updateDownloadStatus(){
        const collectionManager = new CollectionManager()
        for(let fileId in this.fileMap){
            const fileData = this.fileMap[fileId]
            const anime = animeListManager.getAnime(fileData.animeId)
            if(anime){
                collectionManager.buildEpisodeDownloadCollectionItem(fileData.animeId, fileData.episodeId, true, fileData.isPreferred);
            }
        }
        await collectionManager.updateRemoteCollectionStatus();
    }

}

  // Create and export singleton instance
  const downloadManager = new DownloadManager();
  console.log(downloadManager);
  export default downloadManager;
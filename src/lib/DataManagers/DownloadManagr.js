import httpClient from '../HTTPClient';
import AnimeDownloadFile from '../DataTypes/AnimeDownloadFile';
import CollectionManager from '../DataManagers/CollectionManager.js';
import AnimeDownloadPath from '../DataTypes/AnimeDownloadPath';
import animeListManager from '../DataManagers/AnimeListManager.js';
import userSettingsManager from '../DataManagers/UserSettingsManager.js';

class DownloadManager {
    constructor() {
        this.sourcePath =  "/Volumes/Data/Incoming/incoming"
        this.archivePath = "/Volumes/Data/新新番"
        this.archiveTempPath = "/Volumes/Data/Incoming/temp"

        // Configurable Paths
        this.storagePath = "/Volumes/SeattleMedia/Anime/TV版"
        this.storageNSFWPath = "/Volumes/SeattleMedia/Inside"

        this.remotePath = "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring"
        this.remoteIncomingPath = "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/incoming"
        this.remoteTempPath = "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/temp"

        // Path Base
        this.storagePathBase = "Anime/TV版"
        this.storageNSFWPathBase = "Inside"


        this.rawData = {}
        this.fileList = []
        this.fileMap = {}

        this.commandList = []
        this.pathList = []
        this.pathMap = {}

        this.updatePathSettings()
    }

    updatePathSettings(){
        this.storagePath = userSettingsManager.getSettingsByKey("storagePath") + this.storagePathBase
        this.storageNSFWPath = userSettingsManager.getSettingsByKey("storagePath") + this.storageNSFWPathBase
    }

    clearAllData(){
        this.fileList = []
        this.fileMap = {}
        this.commandList = []
        this.pathList = []
        this.pathMap = {}
    }
    async getTorrentLinkList(){
        this.rawData = await httpClient.listTorrentLink()
        console.log("getTorrentLinkListssss: " , this.rawData)
        this.clearAllData()
        this.parseAnimeDownloadFiles()
        this.getDownloadCommends()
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
        
        this.clearAllData()
        this.parseAnimeDownloadFiles()
        if(this.rawData.pathExist){
            this.pathList = []
            this.pathMap = {}
            for(let key in this.rawData.pathExist){
                let pathId = this.rawData.pathExist[key].pathId
                let path = this.rawData.pathExist[key].path
                let exist = this.rawData.pathExist[key].exist
                let pathData = new AnimeDownloadPath(pathId, path, exist)
                this.pathList.push(pathId)
                this.pathMap[pathId] = pathData
            }
        }
        console.log("fileData: ", this.fileList)
        this.getDownloadCommends()

    }

    parseAnimeDownloadFiles(){
        if(this.rawData.files){
            for(let key in this.rawData.files){
                let fileId = this.rawData.files[key].id
                let fileData = new AnimeDownloadFile(fileId)
                fileData.initFromRemoteData(this.rawData.files[key])
                this.fileList.push(fileId)
                
                this.fileMap[fileId] = fileData
            }
        }
    }
    getPathById(pathId){
        return this.pathMap[pathId] ?? null
    }
    getDownloadCommends(){
        let commands = []
        for(let fileId in this.fileMap){
            const fileData = this.fileMap[fileId]
            if(fileData.isReady()){
                for(let task of fileData.tasks){
                    commands.push(task.command)
                }
            }
        }
        console.log("commands: " , commands)
        this.commandList = commands
    }
    generateDownloadCommands(separator = ";"){
        
        return this.commandList.join(separator)
    }

    getFileById(fileId){
        return this.fileMap[fileId]
    }

    async markAllAsComplete(){
        const collectionManager = new CollectionManager()
        
        for(let fileId in this.fileMap){
            const fileData = this.fileMap[fileId]
            if(fileData.isReady()){
                collectionManager.buildEpisodeDownloadCollectionItem(fileData.animeId, fileData.episodeId, true, fileData.isPreferred);
                animeListManager.updateAnimeEpStatus(fileData.animeId, fileData.episodeId, fileData.isPreferred ? 1 : 4);
            }
        }
        await collectionManager.updateRemoteCollectionStatus();
    }



}

  // Create and export singleton instance
  const downloadManager = new DownloadManager();
  const torrentManager = new DownloadManager();

  export { downloadManager, torrentManager};
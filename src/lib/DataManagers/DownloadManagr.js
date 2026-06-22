import httpClient from '../HTTPClient';
import AnimeDownloadFile from '../DataTypes/AnimeDownloadFile';
import CollectionManager from '../DataManagers/CollectionManager.js';
import AnimeDownloadPath from '../DataTypes/AnimeDownloadPath';
import animeListManager from '../DataManagers/AnimeListManager.js';
import userSettingsManager from '../DataManagers/UserSettingsManager.js';
import { PATH_TYPE } from '../../enum.js';
import { DEFAULT_REMOTE_PATH_PREFIX } from '../../defaults.js';

class DownloadManager {
    constructor() {
        this.sourcePath = ""
        this.archivePath = ""
        this.archiveTempPath = ""

        // Configurable Paths
        this.storagePath = ""
        this.storageNSFWPath = ""

        this.remotePath = ``
        this.remoteIncomingPath = ``
        this.remoteTempPath = ``

        // Path Base
        this.storagePathBase = "Anime/TV版"
        this.storageNSFWPathBase = "Inside"


        this.rawData = {}
        this.fileList = []
        this.fileMap = {}

        this.commandList = []
        this.pathList = []
        this.pathMap = {}

        this.selectedFileList = []

    }

    getPath(pathId){
        switch(pathId){
            case PATH_TYPE.SOURCE:
                this.sourcePath = userSettingsManager.getSettingsByKey("sourcePath") + "Incoming/incoming"
                return this.sourcePath;
            case PATH_TYPE.ARCHIVE:
                this.archivePath = userSettingsManager.getSettingsByKey("sourcePath") + "新新番"
                return this.archivePath;   
            case PATH_TYPE.ARCHIVE_TEMP:
                this.archiveTempPath = userSettingsManager.getSettingsByKey("sourcePath") + "Incoming/temp"
                return this.archiveTempPath;
            case PATH_TYPE.REMOTE:
                this.remotePath = `${DEFAULT_REMOTE_PATH_PREFIX}${userSettingsManager.getSeasonPathText()}`
                return this.remotePath;
            case PATH_TYPE.REMOTE_INCOMING:
                this.remoteIncomingPath = `${DEFAULT_REMOTE_PATH_PREFIX}${userSettingsManager.getSeasonPathText()}/incoming`
                return this.remoteIncomingPath;
            case PATH_TYPE.REMOTE_TEMP:
                this.remoteTempPath = `${DEFAULT_REMOTE_PATH_PREFIX}${userSettingsManager.getSeasonPathText()}/temp`
                return this.remoteTempPath;
            case PATH_TYPE.STORAGE:
                this.storagePath = userSettingsManager.getSettingsByKey("storagePath") + this.storagePathBase
                return this.storagePath;
            case PATH_TYPE.STORAGE_NSFW:
                this.storageNSFWPath = userSettingsManager.getSettingsByKey("storagePath") + this.storageNSFWPathBase
                return this.storageNSFWPath;
            
        }
    }


    clearAllData(){
        this.fileList = []
        this.fileMap = {}
        this.commandList = []
        this.pathList = []
        this.pathMap = {}
        this.selectedFileList = []
    }
    async getTorrentLinkList(rssUrl){
        this.rawData = await httpClient.listTorrentLink(rssUrl)
        console.log("getTorrentLinkListssss: " , this.rawData)
        this.clearAllData()
        this.parseAnimeDownloadFiles()
        this.getDownloadCommends()

        for(let fileId in this.fileMap){
            const fileData = this.fileMap[fileId]
            if(fileData && fileData.animeId && fileData.episodeId){
            const animeObject = animeListManager.getAnime(fileData.animeId);
                const episodeObject = animeObject.episodesManager.getEpById(fileData.episodeId);
                const episodeStatus = Number(episodeObject.getStatus());
                
                if(episodeStatus === 1){
                    this.setFileSelected(fileId, false);
                } else if(episodeStatus === 4 && fileData.isPreferred){
                    console.log("episodeStatus: ", episodeStatus, fileData.isPreferred);
                    this.setFileSelected(fileId, true);
                } else if(episodeStatus === 0) {
                    this.setFileSelected(fileId, true);
                }
            }
        }
    }
    async relistDownloadFolder(){
        console.log(
            "relistDownloadFolder: ",
            this.getPath(PATH_TYPE.SOURCE),
            this.getPath(PATH_TYPE.REMOTE), 
            this.getPath(PATH_TYPE.REMOTE_INCOMING), 
            this.getPath(PATH_TYPE.STORAGE), 
            this.getPath(PATH_TYPE.ARCHIVE), 
            this.getPath(PATH_TYPE.STORAGE_NSFW)
        )
        this.rawData = await httpClient.listDownloadFolder({
            sourcePath: this.getPath(PATH_TYPE.SOURCE), 
            remotePath: this.getPath(PATH_TYPE.REMOTE), 
            remoteIncomingPath: this.getPath(PATH_TYPE.REMOTE_INCOMING),
            storagePath: this.getPath(PATH_TYPE.STORAGE), 
            archivePath: this.getPath(PATH_TYPE.ARCHIVE), 
            storageNSFWPath: this.getPath(PATH_TYPE.STORAGE_NSFW),
            remoteTempPath: this.getPath(PATH_TYPE.REMOTE_TEMP),
            archiveTempPath: this.getPath(PATH_TYPE.ARCHIVE_TEMP)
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
    getDownloadCommends(onlySelected = false){
        let commands = []
        for(let fileId in this.fileMap){
            const fileData = this.fileMap[fileId]
            if(fileData.isReady()){
                for(let task of fileData.tasks){
                    if(onlySelected && !this.isFileSelected(fileId)){
                        continue;
                    }
                    commands.push(task.command)
                }
            }
        }
        console.log("commands: " , commands)
        this.commandList = commands
    }
    
    generateDownloadCommands(separator = ";", onlySelected = false){
        this.getDownloadCommends(onlySelected)
        return this.commandList.join(separator)
    }


    getFileById(fileId){
        return this.fileMap[fileId]
    }

    isFileSelected(fileId) {
        return this.selectedFileList.includes(fileId);
    }

    setFileSelected(fileId, selected) {
        if (selected) {
            if (!this.selectedFileList.includes(fileId)) {
                this.selectedFileList.push(fileId);
            }
            return;
        }
        this.selectedFileList = this.selectedFileList.filter(id => id !== fileId);
    }

    toggleFileSelected(fileId) {
        this.setFileSelected(fileId, !this.isFileSelected(fileId));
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
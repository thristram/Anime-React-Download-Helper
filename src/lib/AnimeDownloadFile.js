import animeListManager from './AnimeListManager';
class AnimeDownloadFile {
    
    constructor(id) {
        this.id = id || ""
        this.name = ""
        this.fullPath = ""
        this.extension = ""
        this.size = 0
        this.modifiedAt = ""
        this.episodeNumber = 0
        this.animeId = 0
        this.isPreferred = false
        this.preferredFileName = ""
        this.preferredFolderPath = ""
        this.steps = []
    }

    initFromRemoteData(remoteData){
        this.id = remoteData.id
        this.name = remoteData.name
        this.fullPath = remoteData.fullPath
        this.extension = remoteData.extension
        this.size = remoteData.size
        this.modifiedAt = remoteData.modifiedAt
        this.episodeNumber = remoteData.episodeNumber
        this.animeId = remoteData.animeId
        this.isPreferred = remoteData.isPreferred
        this.preferredFileName = remoteData.preferredFileName
        this.preferredFolderPath = remoteData.preferredFolderPath
        this.offset = remoteData.offset
        this.steps = remoteData.steps
        this.getFileSize();
    }
    
    getDisplayName(){
        const anime = animeListManager.getAnime(this.animeId);
        let season = anime.tmdbSeasonId ? anime.tmdbSeasonId : 1;
        let episode = this.episodeNumber ? this.episodeNumber + (this.offset || 0) : 1;
        let seasonStr = String(season).padStart(2, '0');
        let episodeStr = String(episode).padStart(2, '0');
        return `${anime.getDisplayName()} S${seasonStr}E${episodeStr}`;
    }


    getFileSize(){
        const bytes = Number(this.size) || 0;
        const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
        let value = bytes;
        let unitIndex = 0;
        while (value >= 1024 && unitIndex < units.length - 1) {
            value /= 1024;
            unitIndex++;
        }
        this.fileSize = `${value.toFixed(2)} ${units[unitIndex]}`;
        return this.fileSize;
    }
}

export default AnimeDownloadFile;

/*
    "k_c675vrx0cjbr": {
                "name": "[LoliHouse] Nippon Sangoku - 08 [WebRip 1080p HEVC-10bit AAC SRTx2].mkv",
                "fullPath": "/Volumes/Data/Incoming/incoming/[LoliHouse] Nippon Sangoku - 08 [WebRip 1080p HEVC-10bit AAC SRTx2].mkv",
                "extension": ".mkv",
                "size": 1021384070,
                "modifiedAt": "2026-05-25T03:15:37.000Z",
                "episodeNumber": 8,
                "animeId": 455817091,
                "isPreferred": true,
                "preferredFileName": "日本三國 (2026) S01E08.mkv",
                "preferredFolderPath": "/日本三国 S1",
                "steps": [
                    {
                        "initialized": true,
                        "pathExist": true,
                        "type": "storage",
                        "path": "/Volumes/SeattleMedia/Anime/TV版/日本三国 S1/日本三國 (2026) S01E08.mkv",
                        "intendedPath": "/Volumes/SeattleMedia/Anime/TV版/日本三国 S1",
                        "command": "cp '/Volumes/Data/Incoming/incoming/[LoliHouse] Nippon Sangoku - 08 [WebRip 1080p HEVC-10bit AAC SRTx2].mkv' '/Volumes/SeattleMedia/Anime/TV版/日本三国 S1/日本三國 (2026) S01E08.mkv'"
                    },
                    {
                        "initialized": true,
                        "pathExist": true,
                        "type": "archive",
                        "path": "/Volumes/Data/新新番/日本三国 S1/日本三國 (2026) S01E08.mkv",
                        "intendedPath": "/Volumes/Data/新新番/日本三国 S1",
                        "command": "mv '/Volumes/Data/Incoming/incoming/[LoliHouse] Nippon Sangoku - 08 [WebRip 1080p HEVC-10bit AAC SRTx2].mkv' '/Volumes/Data/新新番/日本三国 S1/日本三國 (2026) S01E08.mkv'"
                    },
                    {
                        "initialized": true,
                        "pathExist": true,
                        "type": "remote",
                        "path": "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/日本三国 S1/[LoliHouse] Nippon Sangoku - 08 [WebRip 1080p HEVC-10bit AAC SRTx2].mkv",
                        "intendedPath": "/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/日本三国 S1",
                        "command": "mv '/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/incoming/[LoliHouse] Nippon Sangoku - 08 [WebRip 1080p HEVC-10bit AAC SRTx2].mkv' '/Volumes/dav.mypikpak.com/1新番 Box 2026 Spring/日本三国 S1/[LoliHouse] Nippon Sangoku - 08 [WebRip 1080p HEVC-10bit AAC SRTx2].mkv'"
                    }
                ],
    */
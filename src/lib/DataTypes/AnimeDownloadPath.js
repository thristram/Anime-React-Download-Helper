class AnimeDownloadPath {
    constructor(pathId, path, exist){
        this.pathId = pathId
        this.path = path
        this.exist = exist
    }
    getDisplayName(){
        switch(this.pathId){
            case "sourcePath":
                return "Local Source"
            case "remotePath":
                return "PickPak WebDAV"
            case "storagePath":
                return "NAS SMB"
            case "archivePath":
                return "Archive"
            default:
                return null
        }
    }
}
export default AnimeDownloadPath;
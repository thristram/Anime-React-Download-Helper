class AnimeDownloadPath {
    constructor(pathId, path, exist){
        this.pathId = pathId
        this.path = path
        this.exist = exist
    }
    getDisplayName(){
        switch(this.pathId){
            case "storagePath":
                return "Local Source"
            case "remotePath":
                return "PickPak SMB"
            case "storagePath":
                return "NAS"
            case "archivePath":
                return "Archive"
            default:
                return null
        }
    }
}
export default AnimeDownloadPath;
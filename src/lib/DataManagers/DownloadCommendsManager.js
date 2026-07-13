import userSettingsManager from './UserSettingsManager';
import { DEFAULT_REMOTE_PATH_PREFIX } from '../../defaults.js';

class DownloadCommendsManager {
    constructor() {
        this.hostSplitter = `\n`;
        this.remoteHost = "http://dav.mypikpak.com/"
        this.staticPath = DEFAULT_REMOTE_PATH_PREFIX
        this.subtitleExt = {
            "tc": ["tc", "cht","jpn&cht", "cht&jpn","jpn-cht","jpn-cht","tcjp","jptc"],
            "sc": ["sc", "chs","jpn&chs", "chs&jpn","jpn-chs","jpn-chs","scjp","jpsc"],
            "jp": ["jp", "jpn","jap"],
        }
        this.filetypes = {
            "subtitle": ["ass", "ssa", "srt"],
            "video": ["mkv", "mp4", "avi", "rmvb"]
        }
        this.outputPaths = ["/Volumes/Movie 4T/Incoming/", "/Users/thristram/Movies/新新番/", "/Volumes/SeattleMedia/Incoming/", "/Volumes/Data/Incoming/", "/Volumes/NVMEData/Incoming/"]

        this.downloadLib = "rclone"
        this.outputPathConfig = 0 // 1: Movie 4T, 2: Local, 3: SeattleMedia NAS, 4: Data HDD
        this.outputType = 1 // 1: download, 2: removeTC
        this.inputPath = ""




    }
    getDefaultRemoteDownloadPath(){
        return `http://dav.mypikpak.com/${encodeURIComponent(userSettingsManager.getSeasonPathText())}/incoming`;
    }
    generateCommands(){
        let commands = []
        if(this.outputType === 4){
            let magnetLinks = this.extractMagnetLinksFromHtml(this.inputPath)
            if(magnetLinks &&magnetLinks.length > 0){
                return magnetLinks.join("\n")
            } else {
                return ""
            }
        }   else    {
            try {
                const fileArray = this.processRemotePath(this.inputPath)
                for(let file of fileArray){
                    let cmd = ""
                    if(this.outputType === 1){
                        cmd = this.generateDownloadCommandforSingleFile(file)
                    } else if(this.outputType === 2) {
                        cmd = this.generateRemoveTCCommandforSingleFile(file)
                    }
                    if(cmd) commands.push(cmd)
                }
                return commands.join(";")
            } catch (error) {
                
            }
            
        }
        
    }
    generateDownloadCommandforSingleFile(fileStruct){
        let command = ""
        if(this.downloadLib === "rclone"){
            command = `rclone copy "pikpak:/${fileStruct.pathname}" "${this.getOutputPath()}${fileStruct.extension ? "" : fileStruct.filename}" --progress --ignore-existing --transfers=3 --checkers=4 --checksum --bwlimit 64M --buffer-size=8M --multi-thread-streams 0 -vv`
        } else if(this.downloadLib === "rsync"){
            command = `rsync -avzh --progress --stats "${fileStruct.SMBPath}" "${this.getOutputPath()}"`
        }
        if(command) return command
        
    }
    generateRemoveTCCommandforSingleFile(fileStruct){
        let command = ""
        if ((fileStruct.fileType === "subtitle" && fileStruct.subtitleLang !== "sc") || !fileStruct.fileType){
            command = `rm -rf "${fileStruct.SMBPath}"`
        } 
        if(command) return command
    }
    getOutputPath(){
        return this.outputPaths[this.outputPathConfig]
    }
    processRemotePath(filePath){
        
        if(filePath.indexOf("http") < 0 && filePath.indexOf("https") < 0 && filePath.indexOf("file://") < 0){
            filePath = `${this.remoteHost}My%20Pack/${encodeURI(filePath)}`
        }
        
        const arr = filePath.split(this.hostSplitter)
        console.log("arr", arr.length)
        var files = []
        for (let item of arr){
            let isLocalPath = false
            const url = new URL(item);
            const pathname = decodeURIComponent(url.pathname).replace("//", "/"); // "/files/image.jpg"
            if(url.protocol === "file:"){
                isLocalPath = true
            }
            const filename = pathname.substring(pathname.lastIndexOf('/') + 1);
    
            var newPath = filePath.split("&").join("-")
            var extension = filename.split('.').pop()
            if(extension == filename){
                extension = ""
            }
            var fileDetail = {
                pathname: pathname,
                filename: filename,
                isFolder: !extension,
                extension: extension,
                SMBPath: isLocalPath ? pathname : `${this.staticPath}${pathname}`,
                fileType: "",
                subtitleLang: ""
            }
            fileDetail.fileType = this.getFileType(fileDetail)
            fileDetail.subtitleLang = this.getSubLang(fileDetail)
            
            
            files.push(fileDetail)  
            
        }
        console.log("files", files)
        return files;
    }
    
    getFileType(fileDetail){
        var fileType = ""
        for(let key in this.filetypes){
            if(this.filetypes[key].indexOf(fileDetail.extension) > -1){
                fileType = key
            }
        }
        return fileType
    }
    
    getSubLang(fileDetail){
        let subtitleLang = ""
        if(fileDetail.fileType === "subtitle"){
            let fileNameChunk = fileDetail.filename.toLowerCase().split(".")
            for(let key in this.subtitleExt){
                for(let sub of this.subtitleExt[key]){
                    if (fileNameChunk.indexOf(sub) > -1){
                        subtitleLang = key
                    }
                }
            
            }
        }
        return subtitleLang
        
    }
    extractMagnetLinksFromHtml(html){
        // Updated regex to handle full magnet links with trackers and parameters
        const magnetLinks = html.match(/magnet:\?xt=urn:btih:[a-f0-9]{40}(?:&[^"\s<>]+)*/g);
        return magnetLinks;
    }

    
}
const downloadCommendsManager = new DownloadCommendsManager();
export default downloadCommendsManager;
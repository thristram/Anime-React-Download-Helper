const hostSplitter = `\n`;
const remoteHost = "http://dav.mypikpak.com/"
const staticPath = "/Volumes/dav.mypikpak.com"

const subtitleExt = {
    "tc": ["tc", "cht","jpn&cht", "cht&jpn","jpn-cht","jpn-cht","tcjp","jptc"],
    "sc": ["sc", "chs","jpn&chs", "chs&jpn","jpn-chs","jpn-chs","scjp","jpsc"],
    "jp": ["jp", "jpn","jap"],
}
const filetypes = {
    "subtitle": ["ass", "ssa", "srt"],
    "video": ["mkv", "mp4", "avi", "rmvb"]
}

function processRemotePath(filePath){
    if(filePath.indexOf("http") < 0){
        filePath = `http://dav.mypikpak.com//My%20Pack/${encodeURI(filePath)}`
    }
    const arr = filePath.split(hostSplitter)
    var files = []
    for (let item of arr){
        
        const url = new URL(item);
        const pathname = decodeURIComponent(url.pathname).replace("//", "/"); // "/files/image.jpg"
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
            SMBPath: `${staticPath}${pathname}`,
            fileType: "",
            subtitleLang: ""
        }
        console.log(fileDetail)
        fileDetail.fileType = getFileType(fileDetail)
        fileDetail.subtitleLang = getSubLang(fileDetail)
        
        
        files.push(fileDetail)  
        
    }

    return files;
}

function getFileType(fileDetail){
    var fileType = ""
    for(let key in filetypes){
        if(filetypes[key].indexOf(fileDetail.extension) > -1){
            fileType = key
        }
    }
    return fileType
}

function getSubLang(fileDetail){
    let subtitleLang = ""
    if(fileDetail.fileType === "subtitle"){
        let fileNameChunk = fileDetail.filename.toLowerCase().split(".")
        for(let key in subtitleExt){
            for(let sub of subtitleExt[key]){
                if (fileNameChunk.indexOf(sub) > -1){
                    subtitleLang = key
                }
            }
        
        }
    }
    return subtitleLang
    
}

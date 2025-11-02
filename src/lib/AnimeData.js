class AnimeData {
    constructor(anime = {}) {
        this.id = anime.id || crypto.randomUUID().substring(0, 8);
        this.name = anime.name || ''
        this.startDate = new Date(anime.startDate) || new Date()
        this.totalEps = parseInt(anime.totalEps) || 0
        this.imgUrl = anime.imgUrl || ''
        this.lastUpdate = new Date(anime.lastUpdate) || new Date()
        this.subtitle = anime.subtitle || ''
        this.downloadUrl = anime.downloadUrl || ''
        this.epsOffset = parseInt(anime.epsOffset) || 0
        this.series = []
        this.ep = anime.ep || {}
        this.completedEps = 0
        this.completed = false;
        this.keyward = ""
        this.bgmId = ""
        this.watchStatus = anime.watchStatus || 0; // 0: Not watched, 1: Completed, 2: Watching Every Week, 3: Watching but wait until the end, -1: Withdrawn
        this.interested = anime.interested || false;
        this.processAnimeEpData(anime.ep)
        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();
    }

    initFromSaveData(saveData){
        this.savedData = saveData
        this.id = saveData.id
        this.name = saveData.name
        this.bgmId = saveData.bgmId || ''
        this.startDate = new Date(saveData.startDate) || new Date()
        this.totalEps = parseInt(saveData.totalEps) || 0
        this.imgUrl = saveData.imgUrl || ''
        this.lastUpdate = new Date(saveData.lastUpdate) || new Date()
        this.subtitle = saveData.subtitle || ''
        this.downloadUrl = saveData.downloadUrl || ''
        this.epsOffset = parseInt(saveData.epsOffset) || 0
        this.watchStatus = saveData.ws || 0;
        this.interested = saveData.interst|| false;
        this.processAnimeEpData(saveData.ep)
        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();
        this.exportSaveData()
    }

    updateAnimeData(animeData = {}){
        this.name = animeData.name
        this.startDate = new Date(animeData.startDate) || new Date()
        this.totalEps = parseInt(animeData.totalEps) || 0
        this.imgUrl = animeData.imgUrl || ''
        this.lastUpdate = new Date()
        this.subtitle = animeData.subtitle || ''
        this.downloadUrl = animeData.downloadUrl || ''
        this.epsOffset = parseInt(animeData.epsOffset) || 0
        this.exportSaveData()

        let epData = structuredClone(this.savedData.ep);
        this.processAnimeEpData(epData)
        this.processAnimeSeriesData();
        this.processAnimeExternalDbData();
    }

    updateWatchStatus(){
        if(this.hasFinishedAir()){
            switch(this.watchStatus){
                case 0:
                    this.watchStatus = 1;
                    break;
                case 1:
                    this.watchStatus = 3;
                    break;
                case 3:
                    this.watchStatus = -1;
                    break;    
                case -1:
                    this.watchStatus = 0;
                    break;
                default:
                    this.watchStatus = 0;
                    break;
            }
        } else {
            switch(this.watchStatus){
                case 0:
                    this.watchStatus = 2;
                    break;
                case 1:
                    this.watchStatus = -1;
                    break;    
                case 2:
                    this.watchStatus = 3;
                    break;
                case 3:
                    this.watchStatus = -1;
                    break;    
                case -1:
                    this.watchStatus = 0;
                    break;
            }
        }
        this.lastUpdate = new Date()
    }

    getWatchStatusText(){
        switch(this.watchStatus){
            case 0:
                return "Not Watched";
            case 1:
                return "Watched";
            case 2:
                return "Following";
            case 3:
                if(this.hasFinishedAir()){
                    return "Watching";
                } else {
                    return "Waiting";
                }
            case -1:
                return "Withdrawn";
            default:
                return "Not watched";
        }
    }
    getWatchStatusColor(){
        switch(this.watchStatus){
            case 0:
                return "outline-secondary";
            case 1:
                return "success";
            case 2:
                return "primary";
            case 3:
                if(this.hasFinishedAir()){
                    return "primary";
                } else {
                    return "outline-primary";
                }
            case -1:
                return "secondary";
            default:
                return "primary";
        }
    }
    processAnimeEpData(epData = {}){
        // Process episodes
        this.ep = {}
        for (let j = 0; j < this.totalEps; j++) {
            const epName = (j + 1).toString();
  
            const airDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * j);
            const availableDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * j + 1);
            
            this.ep[epName] = {
              id: epName,
              name: (epData[epName] && epData[epName].name) ? epData[epName].name : (parseInt(epName) + (this.epsOffset ? this.epsOffset - 1 : 0)).toString(),
              airDate,
              availableDate,
              status: epData[epName] ? parseInt(epData[epName].status) : 0,
              baseStatus: 0,
              buttonStyle: ""
            };
    
            if (this.ep[epName].status === 1) {
                this.completedEps++;
              }
    
            const currentDate = new Date();
            if (currentDate.getTime() <= this.ep[epName].airDate) {
              this.ep[epName].baseStatus = 0;
            } else if (currentDate.getTime() <= this.ep[epName].availableDate) {
              this.ep[epName].baseStatus = 2;
            } else {
              this.ep[epName].baseStatus = 3;
            }
    
        }
    
        if (this.completedEps === this.totalEps) {
            this.completed = true
        } else {
            this.completed = false
        }
    }

    processAnimeExternalDbData(){
        if(this.name){
            let nameArray = this.name.split(" ")
            if(nameArray.length > 0){
                this.keyward = nameArray[0]
            }
        }
        if(this.imgUrl){
            //lain.bgm.tv/r/400/pic/cover/l/11/05/536102_Gohth.jpg
            let bgmImageName = this.getFilenameFromUrl(this.imgUrl)
            if(bgmImageName){
                this.bgmId = bgmImageName.split("_")[0]
            }
        }
    }
    
    // Series Management
    processAnimeSeriesData() {
        const series = [];
        const crossSeason = Math.max(0, (this.totalEps - 4) / 13);
          
        for (let i = 0; i < crossSeason; i++) {
            const date = new Date(this.startDate);
            date.setMonth(date.getMonth() + 3 * i);
            const seriesRaw = {
                year: new Date(date).getFullYear(),
                month: new Date(date).getMonth(),
            };
            series.push(this.getSeriesDateYear(seriesRaw.year, seriesRaw.month));
        }
          
        series.reverse();
        this.series = series
    }

    getSeriesDateYear(year, month) {
        let series = {
            year: parseInt(year),
            month: parseInt(month)
        };
          
        switch (parseInt(series.month)) {
            case 0:
            case 1: series.month = 1; break;
            case 11:
              series.year -= 1;
              series.month = 1;
              break;
            case 2:
            case 3:
            case 4: series.month = 4; break;
            case 5:
            case 6:
            case 7: series.month = 7; break;
            case 8:
            case 9:
            case 10: series.month = 10; break;
        }
          
        
          
        return series;
    }

    
    updateEpStatus(episode, status){
        this.ep[episode].status = status;
        this.lastUpdate = new Date()
    }
    updateInterestStatus(){
        this.interested = !this.interested;
        this.lastUpdate = new Date()
    }
    hasSeriesFilterItem(filterArray = []){
        let seriesString = this.series.map(item => `${item.year}-${item.month}`);
        for(let i in filterArray){
            for(let j in seriesString){
                if(filterArray[i] === seriesString[j]){
                    return true;
                }
            }
        }
        return false;
    }

    hasFinishedAir(){
        const endAirDate = new Date(this.startDate).setDate(this.startDate.getDate() + 7 * (this.totalEps + 1));
        const currentDate = new Date();
        return currentDate > endAirDate;
    }
      
    
    exportSaveData() {
        const saveData = {
            name: this.name,
            startDate: this.startDate.getTime(),
            totalEps: this.totalEps,
            imgUrl: this.imgUrl,
            lastUpdate: this.lastUpdate.getTime(),
            subtitle: this.subtitle,
            downloadUrl: this.downloadUrl,
            epsOffset: this.epsOffset,
            ws: this.watchStatus,
            interst: this.interested,
            bgmId: this.bgmId,
            ep: {},
            
        }
        for(let i in this.ep){
            if(this.ep[i].status){
                saveData.ep[i] = {status: this.ep[i].status};
            }
        }
        this.savedData = saveData

        return saveData
    }


    // Utility method to extract filename from URL
    getFilenameFromUrl(url) {
        if (!url || typeof url !== 'string') {
            return '';
        }
        
        try {
            // Handle URLs with query parameters or fragments
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            
            // Split by '/' and get the last part (filename)
            const pathParts = pathname.split('/');
            const filename = pathParts[pathParts.length - 1];
            
            // Remove any URL encoding
            return decodeURIComponent(filename);
        } catch (error) {
            // If URL parsing fails, try simple string manipulation
            const lastSlashIndex = url.lastIndexOf('/');
            if (lastSlashIndex !== -1) {
                const filename = url.substring(lastSlashIndex + 1);
                // Remove query parameters and fragments
                const cleanFilename = filename.split('?')[0].split('#')[0];
                return decodeURIComponent(cleanFilename);
            }
            return '';
        }
    }

    // Get filename extension from URL
    getFileExtensionFromUrl(url) {
        const filename = this.getFilenameFromUrl(url);
        if (!filename) return '';
        
        const lastDotIndex = filename.lastIndexOf('.');
        if (lastDotIndex !== -1 && lastDotIndex < filename.length - 1) {
            return filename.substring(lastDotIndex + 1).toLowerCase();
        }
        return '';
    }
}

export default AnimeData;
class AnimeEPData {
    constructor(id, localizedName, name, airDate, duration, sort, status) {
        this.id = id || crypto.randomUUID().substring(0, 8);
        this.name = localizedName || ''
        this.origionalName = name || ''
        this.airDate = airDate && new Date(airDate) || new Date()
        this.duration = duration || 0
        this.sort = sort || 0
        this.sortId = 0
        this.status = status || 0
        this.type = 0;

        // Calcuated fields
        this.availableDate = new Date()
        this.baseStatus = 0
        this.buttonStyle = ''
    }

    initFromRemoteEpData(remoteEpData){

        this.id = remoteEpData.id
        this.name = remoteEpData.localizedName
        this.origionalName = remoteEpData.name
        this.airDate = new Date(remoteEpData.airdate)
        this.duration = remoteEpData.duration
        this.sort = remoteEpData.sort
        this.status = remoteEpData.status
        this.type = parseInt(remoteEpData.type)
        this.processEpData();

    }

    processEpData(){
        this.availableDate = new Date(this.airDate).setDate(new Date(this.airDate).getDate() + 1)
        this.baseStatus = 0
        this.buttonStyle = ''

        const currentDate = new Date();
        if (currentDate.getTime() <= this.airDate) {
            this.baseStatus = 0;
        } else if (currentDate.getTime() <= this.availableDate) {
            this.baseStatus = 2;
        } else {
            this.baseStatus = 3;
        }
    }

    updateDownloadStatus(downloadStatus){
        if(downloadStatus){
            this.status = downloadStatus;
        } else {
            if(this.status === 1){
                this.status = 4;
            } else if(this.status === 4){
                this.status = 0;
            } else {
                this.status = 1;
            }
        }
        return this.status;
    }

    getDisplayName(){
        let name = this.name ? this.name : (this.origionalName ? this.origionalName : `Episode ${this.sort}`);
        let sortId = this.sortId ? ` (${this.sortId})` : '';
        return name + sortId;
    }

    isDownloaded(){
        return this.status === 1 || this.status === 4;
    }

    exportDownloadStatus(animeId){
        return {
            contentType: 7,
            contentId: this.id,
            refId: animeId,
            statusType: 51,
            status: this.status,
            context: '',
        };
    }

    setSortId(sortId){
        this.sortId = sortId;
    }


}

export default AnimeEPData;
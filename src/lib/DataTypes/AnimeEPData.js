class AnimeEPData {
    constructor(id, localizedName, name, airDate, duration, sort, status) {
        this.id = id ? String(id) : '';
        this.name = localizedName || '';
        this.origionalName = name || '';
        this.airDate = airDate ? new Date(airDate) : new Date();
        this.duration = duration || 0;
        this.sort = sort || 0;
        this.sortId = 0;
        this.status = status || 0;
        this.type = 0;

        this.availableDate = new Date();
        this.baseStatus = 0;
        this.buttonStyle = '';
    }

    initFromRemoteEpData(remoteEpData) {
        this.id = String(remoteEpData.id);
        this.name = remoteEpData.localizedName || remoteEpData.names?.zh || '';
        this.origionalName = remoteEpData.name || remoteEpData.names?.original || '';
        this.airDate = remoteEpData.airdate
            ? new Date(remoteEpData.airdate)
            : (remoteEpData.airDate ? new Date(remoteEpData.airDate) : new Date());
        this.duration = remoteEpData.duration ?? remoteEpData.durationSec ?? 0;
        this.sort = Number(remoteEpData.sort ?? 0);
        this.status = remoteEpData.status || 0;
        this.type = parseInt(remoteEpData.type, 10) || 0;
        this.processEpData();
    }

    processEpData() {
        this.availableDate = new Date(this.airDate).setDate(new Date(this.airDate).getDate() + 1);
        this.baseStatus = 0;
        this.buttonStyle = '';

        const currentDate = new Date();
        if (currentDate.getTime() <= this.airDate) {
            this.baseStatus = 0;
        } else if (currentDate.getTime() <= this.availableDate) {
            this.baseStatus = 2;
        } else {
            this.baseStatus = 3;
        }
    }

    updateDownloadStatus(downloadStatus) {
        if (downloadStatus) {
            this.status = downloadStatus;
        } else if (this.status === 1) {
            this.status = 4;
        } else if (this.status === 4) {
            this.status = 0;
        } else {
            this.status = 1;
        }
        return this.status;
    }

    getStatus() {
        return this.status;
    }

    getDisplayName() {
        const name = this.name ? this.name : (this.origionalName ? this.origionalName : `Episode ${this.sort}`);
        const sortId = this.sortId ? ` (${this.sortId})` : '';
        return name + sortId;
    }

    isCompleted() {
        return this.status === 1 || this.status === 4;
    }

    isDownloaded() {
        return this.status === 1 || this.status === 4;
    }

    setSortId(sortId) {
        this.sortId = sortId;
    }
}

export default AnimeEPData;

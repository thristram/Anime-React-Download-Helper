class CollectionItem {
    // {"contentType":7,"contentId":787462032,"refId":37999376,"statusType":51,"status":4,"context":""}
    constructor(contentType, contentId, refId, statusType, status, context = "", date = new Date()) {
        this.contentType = contentType;
        this.contentId = contentId;
        this.refId = refId;
        this.statusType = statusType;
        this.status = status;
        this.context = context;
        this.date = date;
    }

    buildJSON(){
        return {
            contentType: this.contentType,
            contentId: this.contentId,
            refId: this.refId,
            statusType: this.statusType,
            status: this.status,
            context: this.context,
            date: this.date
        }
    }
}

export default CollectionItem;
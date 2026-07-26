const getSeasonIdList = () => {
    let seasonIdList = [];
    const currentYear = new Date().getFullYear() - 1;
    for(let i = 0; i < 12; i++){

        seasonIdList.push(`${currentYear + parseInt(i/4)}-${(parseInt(i%4)*3 + 1).toString().padStart(2, '0')}`);
    }
    return seasonIdList;
}

const DEFAULT_NAS_STORAGE_PATH = {
    SEATTLE_MEDIA: "/Volumes/SeattleMedia/",
    ATLANTA_MEDIA: "/Volumes/Movies/",
    MOVIE_4T: "/Volumes/Movie 4T/",
    EXTERNAL_HDD: "/Volumes/Data/",
    NVME_SSD: "/Volumes/NVMEData/",
};

const DEFAULT_LOCAL_STORAGE_PATH = {
    NEW_ANIME: "/Users/thristram/Movies/新新番/",
    MOVIE_4T: "/Volumes/Movie 4T/",
    EXTERNAL_HDD: "/Volumes/Data/",
    NVME_SSD: "/Volumes/NVMEData/",
};

const DEFAULT_SEASON_ID_LIST = getSeasonIdList();

const DEFAULT_SUBTITLE_LIST = [
    {id: "Lolihouse", label: "Lolihouse", query: "Lolihouse"},
    {id: "Jiyukan", label: "桜都字幕组", query: "yingdu"},
    {id: "芝士动物朋友", label: "芝士动物朋友", query: "zhishi"},
    {id: "拨雪寻春", label: "拨雪寻春", query: "boxuexunchun"},
    {id: "ANi", label: "ANi", query: "ani"},
    {id: "黑白字幕组", label: "黑白字幕组", query: "heibai"},
    {id: "SweetSub", label: "SweetSub", query: "sweetsub"},
]

const DEFAULT_REMOTE_PATH_PREFIX = "/Volumes/dav.mypikpak.com/"

export {
    DEFAULT_NAS_STORAGE_PATH,
    DEFAULT_SEASON_ID_LIST,
    DEFAULT_SUBTITLE_LIST,
    DEFAULT_REMOTE_PATH_PREFIX,
    DEFAULT_LOCAL_STORAGE_PATH,
};
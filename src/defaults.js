const getSeasonIdList = () => {
    let seasonIdList = [];
    const currentYear = new Date().getFullYear() - 1;
    for(let i = 0; i < 12; i++){

        seasonIdList.push(`${currentYear + parseInt(i/4)}-${(parseInt(i%4)*3 + 1).toString().padStart(2, '0')}`);
    }
    return seasonIdList;
}

const DEFAULT_STORAGE_PATH = {
    "SEATTLE_MEDIA": "/Volumes/SeattleMedia/",
    "MOVIE_4T": "/Volumes/Movie 4T/",
    "LOCAL": "/Volumes/Data/",
};

const DEFAULT_SEASON_ID_LIST = getSeasonIdList();



export {
    DEFAULT_STORAGE_PATH,
    DEFAULT_SEASON_ID_LIST,
};
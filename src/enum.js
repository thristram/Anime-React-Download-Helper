// UI ENUM

const UI_TAB = {
    TRACK_PROGRESS: 3,
    REVIEW_DOWNLOAD_FOLDER: 5,
    REVIEW_TORRENT_LINK: 6,
    DOWNLOAD_FILES: 1,
    REMOVE_TC: 2,
    EXTRACT_MAGNET_LINKS: 4,
    SETTINGS: 100,
}

const UI_TAB_LABEL = {
    DOWNLOAD_FILES: "Download Files",
    REMOVE_TC: "Remove TC",
    TRACK_PROGRESS: "Track Progress",
    EXTRACT_MAGNET_LINKS: "Extract Magnet Links",
    REVIEW_DOWNLOAD_FOLDER: "Review Download Folder",
    REVIEW_TORRENT_LINK: "Review Torrent Link",
    SETTINGS: "Settings",
}

const UI_TAB_ICON = {
    DOWNLOAD_FILES: "bi-download",
    REMOVE_TC: "bi-scissors",
    TRACK_PROGRESS: "bi-collection-play",
    EXTRACT_MAGNET_LINKS: "bi-magnet",
    REVIEW_DOWNLOAD_FOLDER: "bi-folder2-open",
    REVIEW_TORRENT_LINK: "bi-magnet",
    SETTINGS: "bi-gear",
}

const UI_SEASON_DISPLAY_TYPE = {
    PATH: "path",
    TEXT: "text",
}

// WORKER ENUM
const WORKER_JOB_STATUS = {
    PENDING: 0,
    RUNNING: 1,
    COMPLETED: 2,
    FAILED: 3,
}
const WORKER_TYPE = {
    RCLONE: "rclone",
    TORRENT: "torrent",
    BASH: "bash",
    RSYNC: "rsync",
}
const FILE_MANAGER_TYPE = {
    NEW_ANIME: "newanime",
    CHECK: "check"
}

const FILE_MANAGER_STATUS = {
    PENDING: 0,
    RUNNING: 1,
    COMPLETED: 2,
    FAILED: 3,
}

const FILE_TASK_TYPE = {
    STORAGE: "storage",
    ARCHIVE: "archive",
    REMOTE: "remote",
    COLLECTION: "collection",
}

const PATH_TYPE = {
    SOURCE: "sourcePath",
    ARCHIVE: "archivePath",
    ARCHIVE_TEMP: "archiveTempPath",
    REMOTE: "remotePath",
    REMOTE_INCOMING: "remoteIncomingPath",
    REMOTE_TEMP: "remoteTempPath",
    STORAGE: "storagePath",
    STORAGE_NSFW: "storageNSFWPath",
}

export { 
    WORKER_JOB_STATUS,
    FILE_MANAGER_TYPE,
    FILE_MANAGER_STATUS,
    FILE_TASK_TYPE,
    WORKER_TYPE,
    UI_TAB,
    UI_TAB_LABEL,
    UI_TAB_ICON,
    PATH_TYPE,
    UI_SEASON_DISPLAY_TYPE,
};
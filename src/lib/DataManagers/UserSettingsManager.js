'use client'
import { UI_SEASON_DISPLAY_TYPE } from '@/enum';

class UserSettingsManager {
    constructor() {
        this.localStorage = null
        this.openId = "60000215"
        this.localSettings = {
            "selectedTabs": null,
            "storagePath": "/Volumes/SeattleMedia/",
            "sourcePath": "/Volumes/Data/",
            // "storagePath" : "/Volumes/Movies/",
            "currentSeason": "2026-07",
            "torrentRSS": "https://mikanani.me/RSS/MyBangumi?token=1fLKubYSJC1sjoDS1ZHzbXQOFy23wBjIYsvN4cuhOIU%3d"
        };
        this.remoteSettings = {};
        
    }

    setLocalStorage(localStorage) {
        this.localStorage = localStorage;
        this.loadLocalSettings();
        console.log("this.localSettings: ", this.localSettings);
    }

    loadLocalSettings() {
        const settings = this.localStorage.getItem('userSettings');
        if(!settings){
            return;
        }
        const settingsObj = JSON.parse(settings);
        if(!settingsObj){
            return;
        }
        for(let key in settingsObj){
            this.localSettings[key] = settingsObj[key];
        }
        
    }

    saveLocalSettings() {
        this.localStorage.setItem('userSettings', JSON.stringify(this.localSettings));
    }
    setLocalSettingsByKey(key, value) {
        if(!this.localStorage){
            console.log("localStorage is not set");
            return;
        }
        console.log("setLocalSettingsByKey: ", key, value);
        this.localSettings[key] = value;
        this.saveLocalSettings();
    }
    getSettingsByKey(key) {
        if(this.localSettings.hasOwnProperty(key)){
            console.log("this.localSettings[key]: ", this.localSettings[key]);
            return this.localSettings[key];
        }
        return null;
    }

    getSeasonPathText(seasonId, displayType = UI_SEASON_DISPLAY_TYPE.PATH){
        if(!seasonId){
            seasonId = this.getSettingsByKey('currentSeason');
        }
        const currentSeasonYear = seasonId.split('-')[0];
        const currentSeasonMonth = Number(seasonId.split('-')[1]);
        let prefix = "";
        let text = "";
        switch(displayType){
            case UI_SEASON_DISPLAY_TYPE.PATH:
                prefix = "1新番 Box ";
                text = `${prefix}${currentSeasonYear}`;
                switch(currentSeasonMonth){
                    case 4:
                        text += " Spring";
                        break;
                    case 7:
                        text += " Summer";
                        break;
                    case 10:
                        text += " Fall";
                        break;
                    case 1:
                        text += " Winter";
                        break;
        
                }
                return text;
            case UI_SEASON_DISPLAY_TYPE.TEXT:
                prefix = "";
                return `${prefix}${currentSeasonYear}年${currentSeasonMonth}月新番`;

        }
    }
       
    
}

export default new UserSettingsManager();
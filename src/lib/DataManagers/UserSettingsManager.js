'use client'

class UserSettingsManager {
    constructor() {
        this.localStorage = null
        this.openId = "60000215"
        this.localSettings = {
            "selectedTabs": null,
            "storagePath": "/Volumes/SeattleMedia/",
            // "storagePath" : "/Volumes/Movies/",
            "currentSeason": "2026-04"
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
}

export default new UserSettingsManager();
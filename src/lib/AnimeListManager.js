import AnimeData from './AnimeData';
import AnimeSeriesManager from './AnimeSeriesManager';
import httpClient from './HTTPClient';
import keywordHelper from './helpers/keywordHelper.js';
/**
 * Global Anime Data Manager
 * Handles storage, processing, and management of anime data
 */
class AnimeListManager {
    constructor() {
      this.animeRawData = {}
      this.animeData = {};
      this.animeList = [];
      this.seriesManager = new AnimeSeriesManager();
      this.listeners = [];
      this.storageKey = 'animeList';
      this.initialized = false;
      this.initPromise = null;

      this.fromRemote = true;
      
    }
  

    // Storage Management
    loadEPFromStorage() {
      let epRawData = {}
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const rawData = localStorage.getItem(this.storageKey);
          this.animeRawData = rawData ? JSON.parse(rawData) : {};
          if (rawData) {
            for (let id in this.animeRawData) {
              const anime = this.animeRawData[id];
              
              if(anime.epsOffset){
                for(let i in anime.ep){
                  let epSortIndex = parseInt(i) + anime.epsOffset - 1
                  if(!epRawData[id]){
                    epRawData[id] = {};
                    
                  }
                  epRawData[id][epSortIndex + ""] = anime.ep[i];
                }
              }   else {
                epRawData[id] = anime.ep;
              }
            }
          }
          return epRawData;
        }
      } catch (error) {
        console.error('Error loading EP data from storage:', error);
        return {};
      }
      return {};
    }
    loadFromStorage() {
      try {
        // Check if we're in a browser environment
        if (typeof window !== 'undefined' && window.localStorage) {
          const rawData = localStorage.getItem(this.storageKey);
          this.animeRawData = rawData ? JSON.parse(rawData) : {};
          this.animeData = {};
          this.animeList = [];
          if (rawData) {
            for (let id in this.animeRawData) {
              const anime = this.animeRawData[id];
              anime["id"] = id;
              let animeData = new AnimeData();
              animeData.initFromSaveData(anime);
              this.animeList.push(animeData.id);
              this.animeData[animeData.id] = animeData;
            }
          }
          this.processAnimeProgress();
          
          this.initialized = true;
          this.notifyListeners();
          return true;
        }
      } catch (error) {
        console.error('Error loading anime data from storage:', error);
        this.animeRawData = {};
      } finally {
        if (!this.initialized) {
          this.initialized = true;
          this.notifyListeners();
        }
      }
    }

  
    saveToStorage() {
      let saveData = {}
      let remoteCollectionData = []
      for(let i in this.animeData){
        remoteCollectionData.push(...this.animeData[i].exportRemoteData());
        saveData[i] = this.animeData[i].exportSaveData();
      }
      console.log(JSON.stringify(remoteCollectionData))
      this.animeRawData = saveData
      try {
        // Check if we're in a browser environment
        if (typeof window !== 'undefined' && window.localStorage) {
          localStorage.setItem(this.storageKey, JSON.stringify(saveData));
          this.notifyListeners();
        }
      } catch (error) {
        console.error('Error saving anime data to storage:', error);
      }
    }
  
    async initFromRemoteData() {
      if (this.initialized) {
        return true;
      }
      if (this.initPromise) {
        return this.initPromise;
      }
      this.animeData = {};
      this.animeList = [];
      this.initPromise = new Promise(async (resolve) => {
        if(this.fromRemote){
          const remoteCollectionData = await httpClient.getCustomerCollectionData();
          this.initAnimeFromRemoteCollectionData(remoteCollectionData);
          const remoteAnimeData = await httpClient.getBulkAnimeData(this.animeList);
          this.initFromRemoteAnimeData(remoteAnimeData);
          this.processAnimeProgress();
          this.initialized = true;

        } else {
          this.loadFromStorage();

        }
        
        // this.loadFromStorage();
        resolve(true);
        

      });
      return this.initPromise;

    }

    // Data Management
    initAnimeFromRemoteCollectionData(remoteCollectionData) {
      for(let i in remoteCollectionData){
        let animeCollectionData = remoteCollectionData[i];
        let anime = this.createAnimeObject(animeCollectionData.contentId);
        anime.initFromRemoteCollectionData(animeCollectionData);
      }
    }
    initFromRemoteAnimeData(remoteAnimeData) {
      for(let i in remoteAnimeData){
        let animeData = remoteAnimeData[i];
        let anime = this.getAnime(animeData.id);
        if(anime){
          anime.initFromRemoteAnimeData(animeData);
        }
      }
    }

    createAnimeObject(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        return anime;
      }
      anime = new AnimeData({id: animeId})
      this.animeData[animeId] = anime;
      this.animeList.push(animeId);
      return anime;
    }

    /*form data {
            subtitle: formData.subtitle,
            imgUrl: formData.imgUrl,
            downloadUrl: formData.downloadUrl
        };
    */
    async addAnimeFromFormData(formData){
      let newAnime = new AnimeData();
      newAnime.initAnimeFromFormData(formData);
      const remoteAnimeData = await httpClient.collectAnime({
        bgmId: keywordHelper.getBgmIdFromUrl(formData.imgUrl),
        mikananiId: keywordHelper.getMikananiIdFromUrl(formData.downloadUrl),
        subtitle: formData.subtitle
      });
      if(remoteAnimeData.success){
        newAnime.initFromRemoteAnimeData(remoteAnimeData.data);
        newAnime.lastUpdate = new Date();
        this.animeData[newAnime.id] = newAnime;
        this.animeList.push(newAnime.id);
        this.processAnimeProgress();
        return {success: true, data: newAnime};
      }
      return {success: false, message: remoteAnimeData.message};
    }

    async updateAnimeFromFormData(animeId, formData){
      let anime = this.getAnime(animeId);
      if(anime){
        const response = await httpClient.updateAnimeCollection({
          animeId: anime.id,
          mikananiId: keywordHelper.getMikananiIdFromUrl(formData.downloadUrl),
          subtitle: formData.subtitle
        });
        if(response.success){
          anime.initAnimeFromFormData(formData);
          this.processAnimeProgress();
          return {success: true, data: anime};
        }
        return {success: false, message: response.message};
      }
      return {success: false, message: 'Anime not found'};
    }

    async deleteAnimeFromCollection(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        const response = await httpClient.deleteCollectedAnime({
          animeId: anime.id,
        });
        if(response.success){
          this.deleteAnime(animeId);
          return {success: true, data: anime};
        }
        return {success: false, message: response.message};
      }
      return {success: false, message: 'Anime not found'};
    }

    addAnime(animeData) {
      const newAnime = new AnimeData()
      newAnime.updateAnimeData(animeData)
      this.animeData[newAnime.id] = newAnime;
      this.processAnimeProgress()
      return newAnime;
    }
  
    
    updateAnime(id, animeData) {
      let anime = this.getAnime(id)
      if (anime) {
        anime.updateAnimeData(animeData)
        this.processAnimeProgress();
        this.saveToStorage();
        return anime;

      }
      return null;
    }
  
    deleteAnime(id) {
      if (this.animeData[id]) {
        delete this.animeData[id];
        this.processAnimeProgress();
        this.saveToStorage();
        return true;
      }
      return false;
    }

    updateAnimeWatchStatus(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        anime.updateWatchStatus();
        // this.saveToStorage();
      }
    }

    updateAnimeInterestStatus(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        anime.updateInterestStatus();
        // this.saveToStorage();
      }
    }
    getWatchStatusCountByFilter(filter){
      let count = 0;
      for(let i in this.animeData){
        let anime = this.getAnime(i);
        // if(anime.hasSeriesFilterItem(filter)){
        //   count++;
        // }
      }
      return count;
    }
    getAnimeWatchStatusText(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        return anime.getWatchStatusText();
      }
      return null;
    }
    getAnimeWatchStatusColor(animeId){ 
      let anime = this.getAnime(animeId);
      if(anime){
        return anime.getWatchStatusColor();
      }
      return null;
    }

    getAnime(id) {
      return this.animeData[id.toString()] || null;
    }
  
    getAllAnime() {
      let list = [];
      for(let i in this.animeList){
        list.push(this.animeData[this.animeList[i]]);
      }
      return list;
    }
    
    getFilteredAnimeList(filter){
      // filter = {series, completed, watchStatus, interested}

      let list = this.getAllAnime()
      if(filter.series && Array.isArray(filter.series) && filter.series.length > 0){
        list = this.getFilteredAnimeListBySeries(list, filter.series);
      }
      if(typeof filter.completed === 'boolean'){
        list = this.getFilteredAnimeListByDownloaded(list, filter.completed);
      }
      if(filter.watchStatus && Array.isArray(filter.watchStatus) && filter.watchStatus.length > 0){
        list = this.getFilteredAnimeListByWatchStatus(list, filter.watchStatus);
      }
      if(typeof filter.interested === 'boolean'){
        list = this.getFilteredAnimeListByInterest(list, filter.interested);
      }
      return list;
    }

    getFilteredAnimeListBySeries(inputList, series){
      let list = [];
      for(let i in inputList){
        let anime = inputList[i];
        if(anime.hasSeriesFilterItem(series)){
          list.push(anime);
        }
      }
      return list;
    }

    getFilteredAnimeListByDownloaded(inputList, completed){
      let list = [];
      for(let i in inputList){
        let anime = inputList[i];;
        if(anime.completed === completed){
          list.push(anime);
        }
      }
      return list;
    }
    getFilteredAnimeListByInterest(inputList, interested){
      let list = [];
      for(let i in inputList){
        let anime = inputList[i];;
        if(anime.interested === interested){
          list.push(anime);
        }
      }
      return list;
    }

    getFilteredAnimeListByWatchStatus(inputList, watchStatus){
      let list = [];
      for(let i in inputList){
        let anime = inputList[i];
        for(let statusItem of watchStatus){
          if(typeof statusItem === 'number' && anime.watchStatus === statusItem){
            list.push(anime);
          }
        }
      }
      return list;
    }
    // Episode Management
    updateAnimeEpStatus(id, episode) {
      let anime = this.getAnime(id);
      if (anime && anime.ep[episode]) {
        let status = anime.ep[episode].status;
        if(status === 1){
          status = 4;
        } else if(status === 4){
          status = 0;
        } else {
          status = 1;
        }
        anime.updateEpStatus(episode, status);
        // this.saveToStorage();
      }
    }

    async bulkUpdateAnimeEPStatus(animeId){
      let anime = this.getAnime(animeId);
      let collectionStatusList = [];
      if(anime && anime.ep){
        for(let i in anime.ep){
          let epItem = anime.ep[i];
          if(epItem.status !== 1 && epItem.status !== 4){
            console.log("bulkUpdateAnimeEPStatus: " + epItem.id)
            anime.updateEpStatus(epItem.id, 1, false);
            collectionStatusList.push({
              contentType: 7,
              contentId: epItem.id,
              refId: anime.id,
              statusType: 51,
              status: 1,
              context: '',
            });
          }
          
        }
        await httpClient.updateBulkCollectionStatus(collectionStatusList);
        // this.saveToStorage();
      }
    }


    // Progress Processing
    processAnimeProgress() {
      this.animeList = Object.keys(this.animeData)
      this.animeList.sort((a, b) => new Date(this.animeData[b].lastUpdate).getTime() - new Date(this.animeData[a].lastUpdate).getTime());
      this.seriesManager.initSeriesListFromAnimeList(this.animeData)
      
    }

    // Utility Methods
    getFormattedDateUI(rawDate, offset = 0) {
      const date = new Date(rawDate ? rawDate : new Date());
      const datePlus = new Date(date).setDate(new Date(date).getDate() + offset);
      return new Date(datePlus).toLocaleDateString('en-US', { dateStyle: 'short' });
    }
  
    getFormattedUpdateDate(rawDate) {
      const date = new Date(rawDate ? rawDate : new Date());
      const datePlus = new Date(date).setDate(new Date(date).getDate() + 1);
      return new Date(datePlus).toLocaleDateString("en-US", { weekday: "long" });
    }

  getProgressButtonStyle(status, baseStatus) {
        
    if(status === 0){
      status = baseStatus;
    }
    switch (status) {
      case 1: return "btn-primary";
      case 2: return "btn-outline-success";
      case 3: return "btn-outline-success";
      case 4: return "btn-warning";
      default: return "btn-outline-secondary";
    }
  }

  
    // Event Listeners
    addListener(callback) {
      this.listeners.push(callback);
    }
  
    removeListener(callback) {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    }
  
    notifyListeners() {
      this.listeners.forEach(callback => callback(this.animeData));
    }
  
    // Export/Import
    exportSaveData() {
      return JSON.stringify(this.animeRawData);
    }
    getExportSize() {
      return (JSON.stringify(this.animeRawData).length / 1024 / 1024).toFixed(2);
    }
  
    importData(jsonData) {
      try {
        const data = JSON.parse(jsonData);
        this.animeRawData = data;
        this.saveToStorage();
        this.loadFromStorage();
        return true;
      } catch (error) {
        console.error('Error importing anime data:', error);
        return false;
      }
    }
  
  }
  
  // Create and export singleton instance
  const animeListManager = new AnimeListManager();
  console.log(animeListManager);
  export default animeListManager;
  
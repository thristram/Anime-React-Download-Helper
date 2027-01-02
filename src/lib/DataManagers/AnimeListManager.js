import AnimeData from '../DataTypes/AnimeData';
import AnimeSeriesManager from './AnimeSeriesManager';
import httpClient from '../HTTPClient';
import keywordHelper from '../helpers/keywordHelper.js';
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

      // cache
      this.animeListBySeriesCache = [];
      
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
          const remoteCollectionData = await httpClient.getCustomerCollectionData();
          this.initAnimeFromRemoteCollectionData(remoteCollectionData);
          const remoteAnimeData = await httpClient.getBulkAnimeData(this.animeList);
          this.initFromRemoteAnimeData(remoteAnimeData);
          this.processAnimeProgress();
          this.initialized = true;
          resolve(true);
      
      });
      return this.initPromise;

    }

    // Data Management
    initAnimeFromRemoteCollectionData(remoteCollectionData) {
      if (!Array.isArray(remoteCollectionData)) {
        return;
      }
      for (const animeCollectionData of remoteCollectionData) {
        if (!animeCollectionData?.contentId || animeCollectionData.collected !== true) {
          continue;
        }
        const anime = this.createAnimeObject(animeCollectionData.contentId);
        anime.initFromRemoteCollectionData(animeCollectionData);
      }
    }
    initFromRemoteAnimeData(remoteAnimeData) {
      if (!Array.isArray(remoteAnimeData)) {
        return;
      }
      for (const animeData of remoteAnimeData) {
        if (!animeData?.id) {
          continue;
        }
        const anime = this.getAnime(animeData.id);
        if (anime) {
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
      const aksSubjectId = String(formData.aksSubjectId || '').trim();
      if (!aksSubjectId) {
        return { success: false, message: 'Please search and select an anime from AKS first' };
      }
      const mikananiId = keywordHelper.getMikananiIdFromUrl(formData.downloadUrl) || '';
      const remoteAnimeData = await httpClient.collectAnime({
        aksSubjectId,
        mikananiId,
        subtitle: formData.subtitle,
      });
      if(remoteAnimeData.success){
        const newAnime = new AnimeData({ id: aksSubjectId });
        newAnime.initFromRemoteAnimeData(remoteAnimeData.data);
        newAnime.subtitle = formData.subtitle || '';
        newAnime.lastUpdate = new Date();
        this.animeData[newAnime.id] = newAnime;
        if (!this.animeList.includes(newAnime.id)) {
          this.animeList.push(newAnime.id);
        }

        await this.updateAnimeFromFormData(newAnime.id, formData);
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
          mikananiId: keywordHelper.getMikananiIdFromUrl(formData.downloadUrl) || '',
          subtitle: formData.subtitle,
          addtionalInfo: {
            tmdbId: formData.tmdbId,
            tmdbSeasonId: formData.tmdbSeasonId,
            format: anime.format,
            preferredFileName: formData.preferredFileName,
            preferredFolderPath: formData.preferredFolderPath,
            nsfwFolder: formData.nsfwFolder,
            searchKeywords: formData.searchKeywords,
            tmdbEpisodeOffset: Number(formData.tmdbEpisodeOffset),
          }

        });
        if(response.success){
          if (response.data) {
            anime.initFromRemoteAnimeData(response.data);
          } else {
            anime.initAnimeFromFormData(formData);
          }
          anime.subtitle = formData.subtitle || anime.subtitle;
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


    
  
    deleteAnime(id) {
      if (this.animeData[id]) {
        delete this.animeData[id];
        this.processAnimeProgress();
        return true;
      }
      return false;
    }

    updateAnimeWatchStatus(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        anime.updateWatchStatus();
      }
    }

    updateAnimeInterestStatus(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        anime.updateInterestStatus();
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
      if (id === undefined || id === null) {
        return null;
      }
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
      console.log("getFilteredAnimeList filter selectedSeries: ", filter.series);
      // filter = {series, completed, watchStatus, interested}

      let list = []
      if(filter.series && Array.isArray(filter.series) && filter.series.length > 0){
        if(this.animeListBySeriesCache.length < 1 && this.seriesManager.getSelectedSeries().length > 0){
          list = this.getFilteredAnimeListBySeries(this.getAllAnime(), this.seriesManager.getSelectedSeries());
        } else {
          list = this.animeListBySeriesCache;
        }
      }
      if(typeof filter.completed === 'boolean'){
        list = this.getFilteredAnimeListByDownloaded(list, filter.completed);
      }
      if(filter.watchStatus && Array.isArray(filter.watchStatus) && filter.watchStatus.length > 0){
        list = this.getFilteredAnimeListByWatchStatus(list, filter.watchStatus);
      }
      if(typeof filter.interested === 'boolean' && filter.interested !== null){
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
        if(anime.isCompleted() === completed){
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
    updateAnimeEpStatus(animeId, episodeId, status) {
      let anime = this.getAnime(animeId);
      if(anime){
        anime.updateEpStatus(episodeId, status);
      }
    }

    /*
    episodeList = [
      {
        animeId: 1,
        episodeId: 1,
        status: 1
      }
    ]
    */

    async bulkUpdateAnimeEPStatusByAnimeEpisodeList(episodeList){
      
      if(anime){
        anime.episodesManager.updateAnimeEpStatusByEpisodeId(episodeId, status);
      }
    }

    async bulkUpdateAnimeEPStatusByAnimeId(animeId){
      let anime = this.getAnime(animeId);
      if(anime){
        await anime.episodesManager.updateAllRemainingEpStatusToCompleted();
      }
    }

    selectSeriesByYearMonth(year, month){
      console.log("AnimeListManager: selectSeriesByYearMonth SelectedSeries updatedSeries: ", month, year);
      let updatedSeries = this.seriesManager.selectSeriesByYearMonth(year, month);
      this.animeListBySeriesCache = this.getFilteredAnimeListBySeries(this.getAllAnime(), updatedSeries)
      console.log("animeListBySeriesCache: ", this.animeListBySeriesCache);
      return updatedSeries;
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
      return new Date(datePlus).toLocaleDateString("zh-CN", { weekday: "long" });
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
  
  
  }
  
  // Create and export singleton instance
  const animeListManager = new AnimeListManager();
  console.log(animeListManager);
  export default animeListManager;
  
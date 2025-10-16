import AnimeData from './AnimeData';

/**
 * Global Anime Data Manager
 * Handles storage, processing, and management of anime data
 */
class AnimeListManager {
    constructor() {
      this.animeRawData = {}
      this.animeData = {};
      this.animeList = [];
      this.seriesFilter = {};
      this.selectedSeries = [];
      this.listeners = [];
      this.storageKey = 'animeList';
      this.loadFromStorage();
    }
  
    // Storage Management
    loadFromStorage() {
      try {
        // Check if we're in a browser environment
        if (typeof window !== 'undefined' && window.localStorage) {
          const rawData = localStorage.getItem(this.storageKey);
          if (rawData) {
            this.animeRawData = JSON.parse(rawData);
            for (let id in this.animeRawData) {
              const anime = this.animeRawData[id];
              anime["id"] = id;
              let animeData = new AnimeData();
              animeData.initFromSaveData(anime);
              this.animeList.push(id);
              this.animeData[id] = animeData;
            }

            this.processAnimeProgress();
            this.notifyListeners();
          }
        }
      } catch (error) {
        console.error('Error loading anime data from storage:', error);
        this.animeRawData = {};
      }
    }
  
    saveToStorage() {
      let saveData = {}
      for(let i in this.animeData){
        saveData[i] = this.animeData[i].exportSaveData();
      }
      console.log(saveData)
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
  
    // Data Management
    addAnime(animeData) {
      const newAnime = new AnimeData()
      newAnime.updateAnimeData(animeData)
      this.animeData[newAnime.id] = newAnime;
      this.processAnimeProgress()
      this.saveToStorage();
      return newAnime;
    }
  
    
    updateAnime(id, animeData) {
      let anime = this.getAnime(id)
      if (anime) {
        anime.updateAnimeData(animeData)
        this.processAnimeProgress();
        this.saveToStorage();
        return this.animeData[id];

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
        this.saveToStorage();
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
      // filter = {series, completed, watchStatus, like}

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
      if(typeof filter.liked === 'boolean'){
        list = this.getFilteredAnimeListByLike(list, filter.liked);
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
    getFilteredAnimeListByLike(inputList, liked){
      let list = [];
      for(let i in inputList){
        let anime = inputList[i];;
        if(anime.liked === liked){
          list.push(anime);
        }
      }
      return list;
    }

    getFilteredAnimeListByWatchStatus(inputList, watchStatus){
      let list = [];
      console.log(watchStatus)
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
        this.saveToStorage();
      }
    }

    bulkUpdateAnimeEPStatus(animeId){
      let anime = this.getAnime(animeId);
      if(anime && anime.ep){
        for(let i in anime.ep){
          if(anime.ep[i].status !== 1 && anime.ep[i].status !== 4){
            console.log("bulkUpdateAnimeEPStatus: " + anime.ep[i].id)
            anime.updateEpStatus(anime.ep[i].id, 1);
          }
        }
        this.saveToStorage();
      }
    }


    // Progress Processing
    processAnimeProgress() {
      this.animeList = Object.keys(this.animeData)
      this.animeList.sort((a, b) => new Date(this.animeData[b].lastUpdate).getTime() - new Date(this.animeData[a].lastUpdate).getTime());
      this.setSeriesFilter()
      
    }
    
    setSeriesFilter() {
      this.seriesFilter = {}
      for(let i in this.animeData){
        for(let j in this.animeData[i].series){
          const series = this.animeData[i].series[j];
          if (series.month && series.year) {
            if (!this.seriesFilter[series.year.toString()]) {
              this.seriesFilter[series.year.toString()] = {};
            }
            this.seriesFilter[series.year][series.month] = { 
              year: series.year, 
              month: series.month 
            };
          }
        }
      }
      
    }
    getSeriesYearlist(){
      let list = Object.keys(this.seriesFilter).sort((a, b) => parseInt(b) - parseInt(a));
      return list
    }
    getSeriesMonthFromYear(year){
      let list = Object.keys(this.seriesFilter[year.toString()]).sort((a, b) => parseInt(b) - parseInt(a));
      return list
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
    getSeriesColor(month) {
      switch (parseInt(month.toString())) {
          case 1: return "primary";
          case 4: return "warning";
          case 7: return "danger";
          case 10: return "success";
          default: return "secondary";
      }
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
  
    // Series Filter Management
    setSelectedSeries(series) {
      this.selectedSeries = series;
      this.notifyListeners();
    }
  
    getSelectedSeries() {
      return [...this.selectedSeries];
    }
  
    getSeriesFilter() {
      return { ...this.seriesFilter };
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
  
    // Statistics
    getStatistics() {
      const animeList = Object.values(this.animeData);
      const totalAnime = animeList.length;
      let totalEpisodes = 0;
      let completedEpisodes = 0;
      let ongoingAnime = 0;
      let completedAnime = 0;
  
      animeList.forEach(anime => {
        totalEpisodes += anime.totalEps;
        let completedEps = 0;
        
        if (anime.ep) {
          Object.values(anime.ep).forEach(ep => {
            if (ep.status === 1) {
              completedEpisodes++;
              completedEps++;
            }
          });
        }
        
        if (completedEps === anime.totalEps) {
          completedAnime++;
        } else {
          ongoingAnime++;
        }
      });
  
      return {
        totalAnime,
        totalEpisodes,
        completedEpisodes,
        ongoingAnime,
        completedAnime,
        completionRate: totalEpisodes > 0 ? (completedEpisodes / totalEpisodes * 100).toFixed(1) : 0
      };
    }
  }
  
  // Create and export singleton instance
  const animeListManager = new AnimeListManager();
  console.log(animeListManager);
  export default animeListManager;
  
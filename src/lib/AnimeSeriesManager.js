class AnimeSeriesManager {
    constructor() {
        this.seriesFilter = {};
        this.selectedSeries = [];
    }

    initSeriesListFromAnimeList(animeData){
        for(let i in animeData){
            for(let j in animeData[i].series){
                const series = animeData[i].series[j];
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
      
    // Series Filter Management
    setSelectedSeries(series) {
        this.selectedSeries = series;
        // this.notifyListeners();
      }
    
    getSelectedSeries() {
        return this.selectedSeries;
    }

    getSeriesColorByMonth(month){
        switch (parseInt(month)) {
            case 1: return "primary";
            case 4: return "warning";
            case 7: return "danger";
            case 10: return "success";
            default: return "secondary";
        }
    }

    getSeriesButtonClass = (year, month) => {
        if(this.selectedSeries.length === 0){
            return `btn-outline-${this.getSeriesColorByMonth(month)}`;
        }
        let index = this.isSeriesSelected(year, month);
        if(index < 0){
            return `btn-outline-${this.getSeriesColorByMonth(month)}`;
        } else {
            return `btn-${this.getSeriesColorByMonth(month)}`;
        }
    }

    selectSeriesByYearMonth(year, month){
        let seriesName = `${year}-${month}`;
        let index = this.isSeriesSelected(year, month);
        if(index < 0){
            this.selectedSeries = [...this.selectedSeries, seriesName];            
        }   else {
            this.selectedSeries = this.selectedSeries.filter(item => item !== seriesName);
        }
        return this.selectedSeries;
    }

    isSeriesSelected(year, month){
        let seriesName = `${year}-${month}`;
        return this.selectedSeries.indexOf(seriesName);
    }

    isCurrentSeasonSelected(){
        let currentYear = new Date().getFullYear();
        let currentMonth = new Date().getMonth();
        let month = 0;
        switch(currentMonth){
            case 0:
            case 1:
            case 2:
                month = 1;
                break;
            case 3:
            case 4:
            case 5:
                month = 4;
                break;
            case 6:
            case 7:
            case 8:
                month = 7;
                break;
            case 9:
            case 10:
            case 11:
                month = 10;
                break;
        }
        console.log(currentYear, month)
        return !!(this.selectedSeries.length === 1 && (this.isSeriesSelected(currentYear, month) > -1));
    }

    
}

export default AnimeSeriesManager;
class AnimeSeriesManager {
    constructor() {
        this.seriesFilter = {};
        this.selectedSeries = [];
        // Always set the default series by current date
        this.setSeriesByYearMonth();
        this.selectSeriesByYearMonth();
        console.log("Initial selectedSeries: ", this.selectedSeries);
    }

    getCurrentSeriesByCurrentDate(){
        let currentYear = new Date().getFullYear();
        let currentMonth = this.getStandardSeriesMonthByRandomMoth(new Date().getMonth());
        return this.seriesFilter[currentYear.toString()][currentMonth.toString()];
    }

    getSeriesByYearMonth(year, month){
        if(!month || !year || month < 1 || year < 1 || !Number.isInteger(month) || !Number.isInteger(year)){
            throw new Error(`Invalid year or month: ${year} ${month}`);
        }
        const monthString = this.getStandardSeriesMonthByRandomMoth(month).toString();
        const yearString = year.toString();
        if(!this.seriesFilter[yearString] || !this.seriesFilter[yearString][monthString]){
            return null;
        }
        return this.seriesFilter[yearString][monthString];
    }

    setSeriesByYearMonth(year, month){
        const monthString = month && month > 0 && Number.isInteger(month) ? this.getStandardSeriesMonthByRandomMoth(month).toString() : this.getStandardSeriesMonthByRandomMoth(new Date().getMonth());
        const yearString = year && year > 0 && Number.isInteger(year) ? year.toString() : new Date().getFullYear().toString();
        
        if(!this.seriesFilter[yearString]){
            this.seriesFilter[yearString] = {};
        }
        this.seriesFilter[yearString][monthString] = {
            year: Number(yearString),
            month: Number(monthString)
        };
    }

    initSeriesListFromAnimeList(animeData){
        for(let i in animeData){
            for(let j in animeData[i].series){
                const series = animeData[i].series[j];
                if (series.month && series.year) {
                    this.setSeriesByYearMonth(series.year, series.month);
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
        
        const monthString = month ? this.getStandardSeriesMonthByRandomMoth(month).toString() : this.getStandardSeriesMonthByRandomMoth(new Date().getMonth()).toString();
        const yearString = year ? year.toString() : new Date().getFullYear().toString();

        let seriesName = `${yearString}-${monthString}`;
        let index = this.isSeriesSelected(Number(yearString), Number(monthString));
        if(index < 0){
            this.selectedSeries = [...this.selectedSeries, seriesName];            
        }   else {
            this.selectedSeries = this.selectedSeries.filter(item => item !== seriesName);
        }
        console.log("AnimeSeriesManager: selectSeriesByYearMonth selectedSeries: ", this.selectedSeries);
        return this.selectedSeries;
    }

    isSeriesSelected(year, month){
        let seriesName = `${year}-${month}`;
        return this.selectedSeries.indexOf(seriesName);
    }

    isCurrentSeasonSelected(){
        let currentYear = new Date().getFullYear();
        let currentMonth = new Date().getMonth();
        let month = this.getStandardSeriesMonthByRandomMoth(currentMonth);
        return !!(this.selectedSeries.length === 1 && (this.isSeriesSelected(currentYear, month) > -1));
    }

    isCurrentOrFutureSeasonSelected(){
        let currentYear = new Date().getFullYear();
        let currentMonth = new Date().getMonth();
        let month = Number(this.getStandardSeriesMonthByRandomMoth(currentMonth));

        let selectedSeries = this.getSelectedSeries();
        if(selectedSeries.length !== 1){
            return false;
        }
        const selectedSeriesYearMoth = selectedSeries[0].split("-");
        const selectedSeriesYear = Number(selectedSeriesYearMoth[0]);
        const selectedSeriesMonth = Number(selectedSeriesYearMoth[1]);
        if(selectedSeriesYear > Number(currentYear) || (selectedSeriesYear === Number(currentYear) && selectedSeriesMonth >= Number(month))){
            return true;
        }
        return false;
        
    }

    getStandardSeriesMonthByRandomMoth(month){
        switch(Number(month)){
            case 0:
            case 1:
            case 2:
                return 1;
            case 3:
            case 4:
            case 5:
                return 4;
            case 6:
            case 7:
            case 8:
                return 7;
                break;
            case 9:
            case 10:
            case 11:
                return 10;
            default: throw new Error(`Invalid month: ${month}`);    
        }
    }

    
}

export default AnimeSeriesManager;
'use client';

import React, { useState, useContext, useEffect  } from 'react';
import { Accordion, Button } from 'react-bootstrap';
import { AppContext, useAnimeDataReady } from '@/AppContext';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import AnimeContentComponent from '@/components/AnimeContent.component';
import EditAnimeModalComponent from '@/components/EditAnimeModal.component';

const TrackAnimeProgressComponent = () => {
    const [completedCount, setCompletedCount] = useState(0);
    const [ongoingCount, setOngoingCount] = useState(0);
    const [watchingCount, setWatchingCount] = useState(0);
    const [followingCount, setFollowingCount] = useState(0);
    const [watchedCount, setWatchedCount] = useState(0);
    const [waitingCount, setWaitingCount] = useState(0);
    const [interestedCount, setInterestedCount] = useState(0);
    const [showModal, setShowModal] = useState(false);
    const [modalAnimeId, setModalAnimeId] = useState(0);
    const [activeAccordionKey, setActiveAccordionKey] = useState("0");
    const [selectedWatchStatus, setSelectedWatchStatus] = useState([]);
    const [selectedInterestedStatus, setSelectedInterestedStatus] = useState(null);
    const [selectedSeries, setSelectedSeries] = useState(() => {
        const initialSeries = animeListManager.seriesManager.getSelectedSeries();
        return Array.isArray(initialSeries) ? [...initialSeries] : [];
    });

    const { refreshTick, refreshAnimeList } = useContext(AppContext);
    
    const { isReady: isAnimeDataReady } = useAnimeDataReady();

    useEffect(() => {
        if (!isAnimeDataReady) {
            return;
        }
        // animeListManager.selectSeriesByYearMonth();
        const currentSeries = animeListManager.seriesManager.getSelectedSeries();
        setSelectedSeries(Array.isArray(currentSeries) ? [...currentSeries] : []);
        
        console.log("SelectedSeries updated from component 1: ", currentSeries);
    }, [isAnimeDataReady]);

    
    useEffect(() => {
        console.log("SelectedSeries from effect: ", selectedSeries);
        if (!isAnimeDataReady) {
            return;
        }

        console.log("SelectedSeries from effect 2: ", selectedSeries);
        const totalCount = animeListManager.animeListBySeriesCache.length;
        const ongoingCount = animeListManager.getFilteredAnimeList({series: selectedSeries, completed: false}).length;
        const completedCount = totalCount - ongoingCount;
        const followingCount = animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [2]}).length;
        const waitingCount = animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [3]}).length;
        const watchedCount = animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [1]}).length;
        const watchingCount = followingCount + waitingCount;
        const interestedCount = animeListManager.getFilteredAnimeList({series: selectedSeries, interested: true}).length;


        setOngoingCount(ongoingCount)
        setCompletedCount(completedCount)
        setWatchingCount(watchedCount)
        setFollowingCount(followingCount)
        setWatchedCount(watchedCount)
        setInterestedCount(interestedCount)
        setWaitingCount(waitingCount)
        setWatchingCount(watchingCount)

        if(ongoingCount < 1){
            console.log("ongoingCount", ongoingCount)
            openAccordion("1");
        }   else {
            openAccordion("0");
        }
        
    }, [selectedSeries, refreshTick, isAnimeDataReady])

    useEffect(() => {
        setSelectedWatchStatus([]);
        setSelectedInterestedStatus(null);
    }, [selectedSeries])

    useEffect(() => {
        
        const ongoingCount = animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: selectedWatchStatus, interested: selectedInterestedStatus, completed: false}).length;
        const completedCount = animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: selectedWatchStatus, interested: selectedInterestedStatus, completed: true}).length;
        setOngoingCount(ongoingCount)
        setCompletedCount(completedCount)
        
    }, [selectedWatchStatus, selectedInterestedStatus])


    const selectedSeriesHandler = (year, month) => {
        const updated = animeListManager.selectSeriesByYearMonth(year, month);
        console.log("SelectedSeries updated from handler: ", updated);
        setSelectedSeries(Array.isArray(updated) ? [...updated] : []);
    }

    const hasWatchStatusInFilter = (watchStatus) => {
        for(let watchStatusItem of watchStatus){
            if(!selectedWatchStatus.includes(watchStatusItem)){
                return false;
            }
        }
        return true
    }
    const selectedWatchStatusHandler = (watchStatus) => {
        if(selectedWatchStatus.length === 0 || !hasWatchStatusInFilter(watchStatus)){
            setSelectedWatchStatus([...watchStatus]);
        } else {
            setSelectedWatchStatus([]);
        }

    }
    const selectedInterestedStatusHandler = () => {
        if(selectedInterestedStatus === null){
            setSelectedInterestedStatus(true);
        } else {
            setSelectedInterestedStatus(null);
        }
    }
    const openModal = (animeId) => {
        setModalAnimeId(animeId)
        setShowModal(true)
    };
    const openAccordion = (key) => {
        setActiveAccordionKey(key);
      };

    const onCompleteAnimeAdd = () => {
        refreshAnimeList();
        setShowModal(false)
    }

    const renderOngoingAnime = () => {
        const ongoingAnime = animeListManager.getFilteredAnimeList({
            series: selectedSeries,
            completed: false,
            watchStatus: selectedWatchStatus,
            interested: selectedInterestedStatus,
        });

        if (!animeListManager.seriesManager.isCurrentOrFutureSeasonSelected()) {
            return ongoingAnime.map(anime => (
                <AnimeContentComponent
                    animeObject={anime}
                    onModalOpen={openModal}
                    key={anime.id + "-" + refreshTick}
                />
            ));
        }

        let dayListFromNow = [];
        for(let i = 0; i < 7; i++){
            dayListFromNow.push((new Date().getDate() + i - 1) % 7);
        }
        console.log("dayListFromNow", dayListFromNow)

        return dayListFromNow.flatMap(dayOffset => {
            const animesForDay = ongoingAnime.filter(
                anime => {
                    console.log("anime.getUpdateDateNumber()", anime.getUpdateDateNumber(), dayOffset)
                    return anime.getUpdateDateNumber() === dayOffset
                }
            );
            if (animesForDay.length === 0) {
                return [];
            }

            const animeUpdateDate = new Date(animesForDay[0].startDate).setDate(new Date(animesForDay[0].startDate).getDate() + 1)

            return (
                <div key={`ongoing-day-${dayOffset}`}>
                    <div className="row p-2 rounded-2 pt-3 bg-secondary mb-4">
                        <h5>{new Date(animeUpdateDate).toLocaleDateString("zh-CN", { weekday: "long" }) }</h5>
                    </div>
                    
                    {animesForDay.map(anime => (
                        <AnimeContentComponent
                            animeObject={anime}
                            onModalOpen={openModal}
                            key={anime.id + "-" + refreshTick}
                        />
                    ))}
                </div>
            );
        });
    };

    if (!isAnimeDataReady) {
        return (
            <div className="text-center py-5">
                <h5>Loading anime data...</h5>
            </div>
        );
    }
    return (
        
        <div>
            <div className="mb-3 function-tab function-tab-3">
                
                <div className="row mb-5" id="series-filter">
                    <div className="col-md-10 mb-1">
                    
                    {animeListManager.seriesManager.getSeriesYearlist().map(year => (
                    <div className="mb-3" style={{display: "inline-block"}} key={`series-year-${year}-${refreshTick}`} suppressHydrationWarning>
                        <div className="filter-header-group mr-3">
                            <span className="filter-header filter-header-primary me-2">{year}</span>
                        </div>
                            
                        {animeListManager.seriesManager.getSeriesMonthFromYear(year).map(month => (

                        <div
                            key={`series-selector-${year}-${month}`}
                            className="btn-group me-2 series-selector-button-group"
                            style={{marginTop: "-3px"}}
                            role="group"
                            aria-label="First group"
                            id={`series-selector-${year}-${month}`}
                            data-series-month={month}
                            data-series-year={year}
                        >
                            <button
                                type="button"
                                className={`btn ${animeListManager.seriesManager.getSeriesButtonClass(year, month)} btn-sm`}
                                onClick={() => selectedSeriesHandler(year, month)}
                            >
                                {month}月新番
                            </button>
                        </div>

                        ))}
                    </div>
                    ))}
                    
                    </div>
                    <div className="col-md-2 text-end">
                        <button type="button" className="btn btn-primary" onClick={() => openModal(0)}>Add New</button>
                    </div>
                   

                    <div className="col-md-12">
                    {animeListManager.seriesManager.isCurrentSeasonSelected() ? 
                    <>
                        <div className="filter-header-group mr-3">
                            <span className="filter-header filter-header-primary me-2">Following: {followingCount}/{interestedCount}</span>
                        </div>
                        <div className="btn-group me-2 my-2 series-selector-button-group">
                            <Button  style={{marginTop: "-3px"}}  variant={hasWatchStatusInFilter([2]) ? "primary" : "outline-primary"} size="sm" onClick={() => selectedWatchStatusHandler([2])}>Following</Button>
                        </div>
                        <div className="filter-header-group mr-3">
                            <span className="filter-header filter-header-primary me-2">Waiting: {waitingCount}/{interestedCount}</span>
                        </div>   
                        <div className="btn-group me-2 my-2 series-selector-button-group">
                            <Button  style={{marginTop: "-3px"}}  variant={hasWatchStatusInFilter([3]) ? "primary" : "outline-primary"} size="sm" onClick={() => selectedWatchStatusHandler([3])}>Waiting</Button>
                        </div>    
                    </>
                    :
                    <>
                        <div className="filter-header-group mr-3">
                            <span className="filter-header filter-header-primary me-2">Watching: {watchingCount}/{interestedCount}</span>
                        </div>
                        <div className="btn-group me-2 my-2 series-selector-button-group">
                            <Button  style={{marginTop: "-3px"}}  variant={hasWatchStatusInFilter([2,3]) ? "primary" : "outline-primary"} size="sm" onClick={() => selectedWatchStatusHandler([2,3])}>Watching</Button>
                        </div>
                        <div className="filter-header-group mr-3">
                            <span className="filter-header filter-header-primary me-2">Watched: {watchedCount}/{interestedCount}</span>
                        </div>
                        <div className="btn-group me-2 my-2 series-selector-button-group">
                            <Button  style={{marginTop: "-3px"}}  variant={hasWatchStatusInFilter([1]) ? "success" : "outline-success"} size="sm" onClick={() => selectedWatchStatusHandler([1])}>Watched</Button>
                        </div>
                        
                    </>
                    }       
                        <div className="filter-header-group mr-3">
                            <span className="filter-header filter-header-primary me-2">Interested: {interestedCount}/{ongoingCount + completedCount}</span>
                        </div>
                        <div className="btn-group me-2 my-2 series-selector-button-group">
                            <Button  style={{marginTop: "-3px"}}  variant={selectedInterestedStatus === true ? "danger" : "outline-danger"} size="sm" onClick={() => selectedInterestedStatusHandler()}>Interested</Button>
                        </div>                        
                    </div>

                </div>
            
            </div>
            {/* Test Accordion */}
            <Accordion defaultActiveKey="0" activeKey={activeAccordionKey} onSelect={setActiveAccordionKey}>
                <Accordion.Item eventKey="0">
                    <Accordion.Header>
                        Ongoing Anime&nbsp;<span id="new-anime-count">{`(${ongoingCount}/${completedCount + ongoingCount})`}</span>
                    </Accordion.Header>
                    <Accordion.Body>
                        <div className="container anime-collapsable-content" id="new-anime-content"> 
                            {renderOngoingAnime()}
                        </div>
                    </Accordion.Body>
                </Accordion.Item>

                <Accordion.Item eventKey="1">
                    <Accordion.Header>
                        Downloaded Anime&nbsp;<span id="finished-anime-count">{`(${completedCount}/${completedCount + ongoingCount})`}</span>
                    </Accordion.Header>
                    <Accordion.Body>
                        <div className="container anime-collapsable-content" id="finished-anime-content">
                            {animeListManager.getFilteredAnimeList({series: selectedSeries, completed: true, watchStatus: selectedWatchStatus, interested: selectedInterestedStatus}).map(anime => {
                                return <AnimeContentComponent animeObject={anime} onModalOpen={openModal} key={anime.id + "-" + refreshTick}/>
                            })}
                        </div>
                        </Accordion.Body>
                </Accordion.Item>
            </Accordion>

            <EditAnimeModalComponent
                show={showModal}
                animeId={modalAnimeId}
                onHide={onCompleteAnimeAdd}
            />
        </div>
    );
};

export default TrackAnimeProgressComponent;

'use client';

import React, { useState, useContext, useEffect  } from 'react';
import Accordion from 'react-bootstrap/Accordion';
import { AppContext } from '@/AppContext';
import animeListManager from '@/lib/AnimeListManager';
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
    const [selectedSeries, setSelectedSeries] = useState(() => {
        const initialSeries = animeListManager.seriesManager.getSelectedSeries();
        return Array.isArray(initialSeries) ? [...initialSeries] : [];
    });

    const [isInitialized, setIsInitialized] = useState(animeListManager.initialized);
    const { refreshTick } = useContext(AppContext);

    useEffect(() => {
        let isMounted = true;
        animeListManager.initFromRemoteData().then(() => {
            if (!isMounted) {
                return;
            }
            setIsInitialized(true);
            const currentSeries = animeListManager.seriesManager.getSelectedSeries();
            setSelectedSeries(Array.isArray(currentSeries) ? [...currentSeries] : []);
        });

        return () => {
            isMounted = false;
        };

        
    }, []);


    useEffect(() => {
        if (!isInitialized) {
            return;
        }
        const handleDataUpdate = () => {
            const currentSeries = animeListManager.seriesManager.getSelectedSeries();
            setSelectedSeries(Array.isArray(currentSeries) ? [...currentSeries] : []);
        };
        animeListManager.addListener(handleDataUpdate);
        return () => {
            animeListManager.removeListener(handleDataUpdate);
        };
    }, [isInitialized]);

    useEffect(() => {
        if (!isInitialized) {
            return;
        }
        setOngoingCount(animeListManager.getFilteredAnimeList({series: selectedSeries, completed: false}).length)
        setCompletedCount(animeListManager.getFilteredAnimeList({series: selectedSeries, completed: true}).length)
        setWatchingCount(animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [2,3]}).length)
        setFollowingCount(animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [2]}).length)
        setWatchedCount(animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [1]}).length)
        setInterestedCount(animeListManager.getFilteredAnimeList({series: selectedSeries, interested: true}).length)
        setWaitingCount(animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [3]}).length)
    }, [selectedSeries, refreshTick, isInitialized])

    const selectedSeriesHandler = (year, month) => {
        const updated = animeListManager.seriesManager.selectSeriesByYearMonth(year, month);
        setSelectedSeries(Array.isArray(updated) ? [...updated] : []);
    }


    const openModal = (animeId) => {
        setModalAnimeId(animeId)
        setShowModal(true)
    };

    if (!isInitialized) {
        return (
            <div className="text-center py-5">
                <h5>Loading anime data...</h5>
            </div>
        );
    }
    return (
        
        <div>
            <div className="mb-3 function-tab function-tab-3">
                <div className="row mb-4">
                    <div className="col-md-10">
                        <h4>Track Anime Progress</h4>
                    </div>
                    <div className="col-md-2 text-end">
                        <button type="button" className="btn btn-primary" onClick={() => openModal(0)}>Add New</button>
                    </div>
                </div>
                <div className="row mb-2" id="series-filter">
                    <div className="col-md-8">
                    {animeListManager.seriesManager.getSeriesYearlist().map(year => (
                        <div className="row mb-3" key={`anime-filter-${year}-${refreshTick}`} suppressHydrationWarning>
                            <div className="col-md-1 pt-1">
                                <h5>{year}</h5>
                            </div>
                            <div className="col-md-11">
                            
                                {animeListManager.seriesManager.getSeriesMonthFromYear(year).map(month => (
                                    <div
                                        key={`series-selector-${year}-${month}`}
                                        className="btn-group me-2 series-selector-button-group"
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
                                            {year}年{month}月新番
                                        </button>
                                    </div>
                                ))}
                            
                            </div>
                        </div>
                    ))}
                    </div>
                    {animeListManager.seriesManager.isCurrentSeasonSelected() ? 
                    <div className="col-md-4">                     
                        <h5>Following: {followingCount}/{interestedCount}</h5>
                        <h5>Waiting: {waitingCount}/{interestedCount}</h5>
                        <h5>Interested: {interestedCount}/{ongoingCount + completedCount}</h5>
                    </div>
                    :
                    <div className="col-md-4">                     
                        <h5>Watching: {watchingCount}/{interestedCount}</h5>
                        <h5>Watched: {watchedCount}/{interestedCount}</h5>
                        <h5>Interested: {interestedCount}/{ongoingCount + completedCount}</h5>
                    </div>
                    }
                </div>
            
            </div>
            {/* Test Accordion */}
            <Accordion defaultActiveKey="0">
                <Accordion.Item eventKey="0">
                    <Accordion.Header>
                        Ongoing Anime&nbsp;<span id="new-anime-count">{`(${ongoingCount}/${completedCount + ongoingCount})`}</span>
                    </Accordion.Header>
                    <Accordion.Body>
                        <div className="container" id="new-anime-content"> 
                            {animeListManager.getFilteredAnimeList({series: selectedSeries, completed: false}).map(anime => {
                                return <AnimeContentComponent animeObject={anime} onModalOpen={openModal} key={anime.id + "-" + refreshTick}/>
                            })}
                        </div>
                    </Accordion.Body>
                </Accordion.Item>

                <Accordion.Item eventKey="1">
                    <Accordion.Header>
                        Downloaded Anime&nbsp;<span id="finished-anime-count">{`(${completedCount}/${completedCount + ongoingCount})`}</span>
                    </Accordion.Header>
                    <Accordion.Body>
                        <div className="container" id="finished-anime-content">
                            {animeListManager.getFilteredAnimeList({series: selectedSeries, completed: true}).map(anime => {
                                return <AnimeContentComponent animeObject={anime} onModalOpen={openModal} key={anime.id + "-" + refreshTick}/>
                            })}
                        </div>
                        </Accordion.Body>
                </Accordion.Item>
            </Accordion>

            <EditAnimeModalComponent
                show={showModal}
                animeId={modalAnimeId}
                onHide={() => setShowModal(false)}
            />
        </div>
    );
};

export default TrackAnimeProgressComponent;

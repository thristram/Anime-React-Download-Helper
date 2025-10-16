'use client';

import React, { useState, useContext, useEffect  } from 'react';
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
    const [selectedSeries, setSelectedSeries] = useState([]);
    const [accordionState, setAccordionState] = useState({
        ongoing: true,
        downloaded: false
    });
    const { updateIdForEdit, refreshTick } = useContext(AppContext);

    useEffect(() => {
        // Force Bootstrap accordion initialization
        const initializeAccordion = () => {
            if (typeof window !== 'undefined' && window.bootstrap) {
                console.log('Initializing Bootstrap accordion...');
                
                // Get all accordion buttons
                const accordionButtons = document.querySelectorAll('[data-bs-toggle="collapse"]');
                console.log('Found accordion buttons:', accordionButtons.length);
                
                accordionButtons.forEach((button, index) => {
                    console.log(`Button ${index}:`, button);
                    
                    // Remove any existing event listeners
                    const newButton = button.cloneNode(true);
                    button.parentNode.replaceChild(newButton, button);
                    
                    // Add click event listener
                    newButton.addEventListener('click', (e) => {
                        e.preventDefault();
                        console.log('Accordion button clicked:', e.target);
                        
                        const targetId = newButton.getAttribute('data-bs-target');
                        const targetElement = document.querySelector(targetId);
                        console.log('Target element:', targetElement);
                        
                        if (targetElement) {
                            const collapse = new window.bootstrap.Collapse(targetElement, {
                                toggle: true
                            });
                            console.log('Collapse instance created');
                        }
                    });
                });
            } else {
                console.log('Bootstrap not loaded yet, retrying...');
                setTimeout(initializeAccordion, 200);
            }
        };

        // Initialize after a short delay to ensure DOM is ready
        setTimeout(initializeAccordion, 100);

        

    }, [refreshTick]);

    useEffect(() => {
        // let list = 
        setOngoingCount(animeListManager.getFilteredAnimeList({series: selectedSeries, completed: false}).length)
        setCompletedCount(animeListManager.getFilteredAnimeList({series: selectedSeries, completed: true}).length)
        setWatchingCount(animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [2,3]}).length)
        setFollowingCount(animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [2]}).length)
        setWatchedCount(animeListManager.getFilteredAnimeList({series: selectedSeries, watchStatus: [1]}).length)
    }, [selectedSeries])

    const selectedSeriesHandler = (year, month) => {
        let seriesName = `${year}-${month}`;
        let index = selectedSeries.indexOf(seriesName);
        if(index < 0){
            setSelectedSeries(prev => {
                let updated = [...prev, seriesName]
                animeListManager.setSelectedSeries(updated)
                return updated
            });
        } else {
            setSelectedSeries(prev => {
                let updated = [...prev]
                updated.splice(index, 1)
                animeListManager.setSelectedSeries(updated)
                return updated
            });
        }
    }

    const handleAccordionToggle = (section) => {
        setAccordionState(prev => {
            const newState = { ...prev };
            if (section === 'ongoing') {
                newState.ongoing = !prev.ongoing;
                newState.downloaded = false; // Close other section
            } else if (section === 'downloaded') {
                newState.downloaded = !prev.downloaded;
                newState.ongoing = false; // Close other section
            }
            return newState;
        });
    }
    const getSeriesButtonClass = (year, month) => {
        if(selectedSeries.length === 0){
            return `btn-outline-${getSeriesColor(month)}`;
        }
        let seriesName = `${year}-${month}`;
        let index = selectedSeries.indexOf(seriesName);
        if(index < 0){
            return `btn-outline-${getSeriesColor(month)}`;
        } else {
            return `btn-${getSeriesColor(month)}`;
        }
    }
    const getSeriesColor = (month) => {
        switch (parseInt(month.toString())) {
            case 1: return "primary";
            case 4: return "warning";
            case 7: return "danger";
            case 10: return "success";
            default: return "secondary";
        }
    }
    const openModal = () => {
        const modal = new window.bootstrap.Modal(
          document.getElementById("newAnimeModal")
        ); 
        updateIdForEdit("")
        modal.show();
    };
    return (
        
        <div>
            <div className="mb-3 function-tab function-tab-3">
                <div className="row mb-4">
                    <div className="col-md-10">
                        <h4>Track Anime Progress</h4>
                    </div>
                    <div className="col-md-2 text-end">
                        <button type="button" className="btn btn-primary" onClick={openModal}>Add New</button>
                    </div>
                </div>
                <div className="row mb-2" id="series-filter">
                    <div className="col-md-8">
                    {animeListManager.getSeriesYearlist().map(year => (
                        <div className="row mb-3" key={`anime-filter-${year}-${refreshTick}`} suppressHydrationWarning>
                            <div className="col-md-1 pt-1">
                                <h5>{year}</h5>
                            </div>
                            <div className="col-md-11">
                            
                                {animeListManager.getSeriesMonthFromYear(year).map(month => (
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
                                            className={`btn ${getSeriesButtonClass(year, month)} btn-sm`}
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
                    <div className="col-md-4">
                        <h5>Following: {followingCount}</h5>
                        <h5>Watching: {watchingCount}</h5>
                        <h5>Watched: {watchedCount}</h5>
                        <h5>Progress: {watchedCount}/{completedCount + ongoingCount}</h5>
                    </div>
                    
                </div>
            </div>
            {/* Test Accordion */}
            <div className="mb-3">
                
                <div className="collapse" id="testCollapse">
                    <div className="card card-body">
                        This is a test accordion to see if Bootstrap is working.
                    </div>
                </div>
            </div>

            <div className="accordion" id="accordionExample">
                <div className="accordion-item">
                    <h2 className="accordion-header" id="headingOne">
                        <button 
                            className={`accordion-button ${!accordionState.ongoing ? 'collapsed' : ''}`}
                            type="button" 
                            onClick={() => handleAccordionToggle('ongoing')}
                            aria-expanded={accordionState.ongoing}
                            aria-controls="collapseOne"
                        >
                            Ongoing Anime&nbsp;<span id="new-anime-count">{`(${ongoingCount}/${completedCount + ongoingCount})`}</span>
                        </button>
                    </h2>
                    <div 
                        id="collapseOne" 
                        className={`accordion-collapse collapse ${accordionState.ongoing ? 'show' : ''}`}
                        aria-labelledby="headingOne"
                    >
                        <div className="accordion-body text-center">
                            <div className="container" id="new-anime-content"> 
                                {animeListManager.getFilteredAnimeList({series: selectedSeries, completed: false}).map(anime => {
                                    return <AnimeContentComponent animeObject={anime} key={anime.id + "-" + refreshTick}/>
                                })}
                                
                            </div>
                        </div>
                    </div>
                </div>
                <div className="accordion-item">
                    <h2 className="accordion-header" id="headingTwo">
                        <button 
                            className={`accordion-button ${!accordionState.downloaded ? 'collapsed' : ''}`}
                            type="button" 
                            onClick={() => handleAccordionToggle('downloaded')}
                            aria-expanded={accordionState.downloaded}
                            aria-controls="collapseTwo"
                        >
                            Downloaded Anime&nbsp;<span id="finished-anime-count">{`(${completedCount}/${completedCount + ongoingCount})`}</span>
                        </button>
                    </h2>
                    <div 
                        id="collapseTwo" 
                        className={`accordion-collapse collapse ${accordionState.downloaded ? 'show' : ''}`}
                        aria-labelledby="headingTwo"
                    >
                        <div className="accordion-body text-center">
                            <div className="container" id="finished-anime-content">
                                {animeListManager.getFilteredAnimeList({series: selectedSeries, completed: true}).map(anime => {
                                    return <AnimeContentComponent animeObject={anime} key={anime.id + "-" + refreshTick}/>
                                })}
                            
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <EditAnimeModalComponent/>
        </div>
    );
};

export default TrackAnimeProgressComponent;

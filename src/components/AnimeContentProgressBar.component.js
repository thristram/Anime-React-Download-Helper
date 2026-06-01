'use client';

import React, { useState, useContext } from 'react';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import { AppContext } from '@/AppContext';
import { Button, Tooltip, OverlayTrigger } from 'react-bootstrap';

const AnimeContentProgressBarComponent = ({animeId}) => {
    const [tick, setTick] = useState(0);
    const handleUpdateWatchStatus = (animeId, episodeId) => {
        animeListManager.updateAnimeEpStatus(animeId, episodeId)
        setTick(tick + 1)
    }
    const animeObject = animeListManager.getAnime(animeId);
    if(!animeObject) return null;
    return (
        <div className="btn-toolbar" role="toolbar" aria-label="Toolbar with button groups" key={`progress-${animeObject.id}-${tick}`}>
                        
            {animeObject.episodesManager.getEPTypes().map(EPType => (
            <React.Fragment key={`progress-${animeObject.id}-${EPType}`}>     
                <div className="btn-group" role="group" aria-label="First group">
                    <span className="ep-header filter-header-primary me-2">{animeObject.episodesManager.getEPTypeName(EPType)}</span>
                </div>
                {animeObject.episodesManager.getSortedEpData(EPType).map(item => (
                    <div className="btn-group me-2 mb-3" role="group" aria-label="First group" key={`progress-${animeObject.id}-${item.id}`}>
                        <OverlayTrigger
                            placement="top"
                            overlay={<Tooltip data-bs-theme="dark">{item.getDisplayName()} <br/> Aired On: {animeListManager.getFormattedDateUI(item.airDate, 1)}</Tooltip>}
                        >
                            <Button
                                type="button"
                                variant={animeListManager.getProgressButtonStyle(item.status, item.baseStatus)}
                                className={`btn + ${animeListManager.getProgressButtonStyle(item.status, item.baseStatus)} btn-sm`}
                                onClick={() => {
                                    handleUpdateWatchStatus(animeObject.id, item.id)
                                }}
                            >
                                {item.sort}
                            </Button>
                        </OverlayTrigger>

                    </div>
                ))}
            </React.Fragment>   
            ))}
            
            {!animeObject.isCompleted() && animeObject.hasFinishedAir() &&
            <div className="btn-group mb-3" role="group" aria-label="First group" key={`progress-${animeObject.id}-complete-all`}>
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={async () => {
                        await animeListManager.bulkUpdateAnimeEPStatusByAnimeId(animeObject.id)
                        setTick(tick + 1)
                    }}>Complete All</button>
            </div>
            }
        </div>
    );
};


export default AnimeContentProgressBarComponent;
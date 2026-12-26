'use client';

import React, { useState, useContext } from 'react';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import { AppContext } from '@/AppContext';
import { Button, Tooltip, OverlayTrigger } from 'react-bootstrap';
import AnimeContentProgressBarComponent from '@/components/AnimeContentProgressBar.component';

const AnimeContentComponent = ({animeObject, onModalOpen}) => {
    const [tick, setTick] = useState(0);
    const { updateOutputText } = useContext(AppContext);

    const openModal = (animeObject) => {
        console.log("Set modal anime id: " + animeObject.id)
        onModalOpen(animeObject.id)
    };
    const handleUpdateWatchStatus = (animeId, episodeId) => {
        animeListManager.updateAnimeEpStatus(animeId, episodeId)
        setTick(tick + 1)
    }
    return (
        <div>
            <div
                className={
                    [
                        "row border-bottom anime-content mt-2 mb-4 anime-series",
                        ...(animeObject.series || []).map(
                            item => `anime-series-${item.year || 0}-${item.month || 0}`
                        )
                    ].join(' ')
                }>
                <div className="col-auto text-start mb-4 anime-left flex-shrink-0" style={{ width: "160px" }}>
                    <a
                        href={animeObject.downloadUrl ?? "#"}
                        target={animeObject.downloadUrl ? "_blank" : undefined}
                        rel={animeObject.downloadUrl ? "noopener noreferrer" : undefined}
                    >
                        <img
                            src={animeObject.imgUrl || "https://mikanani.me/images/noimageavailble_icon.png"} 
                            width={120} 
                            height={120}
                            alt={animeObject.getDisplayName()}
                            style={{ width: "120px", height: "auto" }}
                            className="rounded-2"
                        />
                    </a>
                </div>
                <div className="col text-start anime-right" style={{ minWidth: 0 }}>
                <div className="row">
                    <div className="col">
                        <div className="d-flex align-items-center gap-2">
                            <h3>{animeObject.getDisplayName()}</h3>
                            {animeObject.getBangumiUrl() &&
                            <a className="btn btn-sm btn-outline-secondary" href={animeObject.getBangumiUrl()} target="_blank" rel="noopener noreferrer" style={{marginTop: "-8px"}}>
                                <img src="01.gif" alt="icon" style={{width: "15px"}}/>
                            </a>
                            }
                            {animeObject.hasTmdbReference() &&
                            <a className="btn btn-sm btn-outline-secondary" href={animeObject.getTmdbUrl()} target="_blank" rel="noopener noreferrer" style={{marginTop: "-8px"}}>
                                <img src="tmdb.svg" alt="icon" style={{width: "18px"}}/>
                            </a>
                            }
                            {animeObject.getMikananiUrl() &&
                            <a className="btn btn-sm btn-outline-secondary" href={animeObject.getMikananiUrl()} target="_blank" rel="noopener noreferrer" style={{marginTop: "-8px"}}>
                                <img src="mikan-pic.png" alt="icon" style={{width: "20px"}}/>
                            </a>
                            }
                            <a className="btn btn-outline-primary btn-sm" onClick={() => openModal(animeObject)} style={{marginTop: "-9px"}}>Edit</a>
                        </div>
                        <small className="d-inline-flex mb-3 me-2 px-2 py-1 fw-semibold border rounded-2 text-warning-emphasis bg-warning-subtle border-warning-subtle">
                            <i className="bi bi-star-fill"></i>
                            <span className="ms-1">{animeObject.getRating()}</span>
                        </small>

                        {animeObject.series.map(item => (
                        <small className={
                            ["d-inline-flex mb-3 me-2 px-2 py-1 fw-semibold border rounded-2",
                            `text-${animeListManager.seriesManager.getSeriesColorByMonth(item.month)}-emphasis bg-${animeListManager.seriesManager.getSeriesColorByMonth(item.month)}-subtle border-${animeListManager.seriesManager.getSeriesColorByMonth(item.month)}-subtle`
                            ].join(' ')
                        } key={'series-' + animeObject.id + '-' + item.year + '-' + item.month}>
                            {`${item.year}年${item.month}月新番`}
                        </small>
                        ))}

                        
                        <span>{animeObject.subtitle || "N/A"} · Air Date: {animeListManager.getFormattedDateUI(animeObject.startDate, 1)} · {animeListManager.getFormattedUpdateDate(animeObject.startDate)}</span>
                        
                    </div>
                    <div className="col-md-auto text-end">


                        {animeObject.interested ? 
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => {
                            animeListManager.updateAnimeInterestStatus(animeObject.id)
                            setTick(tick + 1)
                        }}><i className="bi bi-heart-fill"></i></button>
                        : 
                        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => {
                            animeListManager.updateAnimeInterestStatus(animeObject.id)
                            setTick(tick + 1)
                        }}><i className="bi bi-heart"></i></button>
                        }

                        <button type="button" className={`btn btn-${animeObject.getWatchStatusColor()} btn-sm ms-2`} onClick={() => {
                            animeListManager.updateAnimeWatchStatus(animeObject.id)
                            setTick(tick + 1)
                        }}>{animeObject.getWatchStatusText()}</button>

                    </div>  
                </div>
                <div className="mt-2 mb-3">
                    <h5>Progress</h5>
                    <AnimeContentProgressBarComponent animeId={animeObject.id} />
                    
                        
                </div>
            </div>
            </div>
            
        

        </div>
    );
};

export default AnimeContentComponent;

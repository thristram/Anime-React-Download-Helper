'use client';

import React, { useState, useContext } from 'react';
import animeListManager from '@/lib/AnimeListManager';
import { AppContext } from '@/AppContext';
import { Button, Tooltip, OverlayTrigger } from 'react-bootstrap';

const AnimeContentComponent = ({animeObject, onModalOpen}) => {
    const [tick, setTick] = useState(0);
    const { updateOutputText } = useContext(AppContext);

    const openModal = (animeObject) => {
        console.log("Set modal anime id: " + animeObject.id)
        onModalOpen(animeObject.id)
    };
    const handleUpdateWatchStatus = (animeId, episodeId) => {
        animeListManager.updateAnimeEpStatus(animeId, episodeId)
        updateOutputText(animeListManager.exportSaveData())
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
                <div className="col-sm-12 col-md-3 col-lg-2 text-start mb-4 anime-left">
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
                <div className="col-sm-12 col-md-9 col-lg-10 text-start anime-right">
                <div className="row">
                    <div className="col">
                        <div className="d-flex align-items-center gap-2">
                            <h3>{animeObject.getDisplayName()}</h3>
                            {animeObject.bgmId &&
                            <a className="btn btn-sm btn-outline-secondary" href={`https://bgm.tv/subject/${animeObject.bgmId}`} target="_blank" rel="noopener noreferrer" style={{marginTop: "-8px"}}>
                                <img src="01.gif" alt="icon" style={{width: "15px"}}/>
                            </a>
                            }
                            {animeObject.keyward &&
                            <a className="btn btn-sm btn-outline-secondary" href={`https://www.themoviedb.org/search?query=${animeObject.keyward}`} target="_blank" rel="noopener noreferrer" style={{marginTop: "-8px"}}>
                                <img src="tmdb.svg" alt="icon" style={{width: "18px"}}/>
                            </a>
                            }
                            <a className="btn btn-outline-primary btn-sm" onClick={() => openModal(animeObject)} style={{marginTop: "-9px"}}>Edit</a>
                        </div>

                        {animeObject.series.map(item => (
                        <small className={
                            ["d-inline-flex mb-3 me-2 px-2 py-1 fw-semibold border rounded-2",
                            `text-${animeListManager.seriesManager.getSeriesColorByMonth(item.month)}-emphasis bg-${animeListManager.seriesManager.getSeriesColorByMonth(item.month)}-subtle border-${animeListManager.seriesManager.getSeriesColorByMonth(item.month)}-subtle`
                            ].join(' ')
                        } key={'series-' + animeObject.id + '-' + item.year + '-' + item.month}>
                            {`${item.year}年${item.month}月新番`}
                        </small>
                        ))}

                        
                        <span>{animeObject.subtitle || "N/A"} · Air Date: {animeListManager.getFormattedDateUI(animeObject.startDate, 1)} · Update Every {animeListManager.getFormattedUpdateDate(animeObject.startDate)}</span>
                        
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
                    <div className="btn-toolbar" role="toolbar" aria-label="Toolbar with button groups" key={`progress-${animeObject.id}-${tick}`}>
                        <div className="btn-group" role="group" aria-label="First group">
                            <span className="ep-header filter-header-primary me-2">EP</span>
                        </div>
                        {animeObject.episodesManager.getSortedEpData().map(item => (
                            <div className="btn-group me-2 mb-3" role="group" aria-label="First group" key={`progress-${animeObject.id}-${item.id}`}>
                                <OverlayTrigger
                                    placement="top"
                                    overlay={<Tooltip>{item.getDisplayName()} <br/> Aired On: {animeListManager.getFormattedDateUI(item.airDate, 1)}</Tooltip>}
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
                        {animeObject.episodesManager.getEpCountByType(1) > 0 &&
                        <>
                            <div className="btn-group" role="group" aria-label="First group">
                                <span className="ep-header filter-header-primary me-2">SP</span>
                            </div>
                            {animeObject.episodesManager.getSortedEpData(1).map(item => (
                                <div className="btn-group me-2 mb-3" role="group" aria-label="First group" key={`progress-${animeObject.id}-${item.id}`}>
                                    <OverlayTrigger
                                        placement="top"
                                        overlay={<Tooltip>{item.getDisplayName()} <br/> Aired On: {animeListManager.getFormattedDateUI(item.airDate, 1)}</Tooltip>}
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
                        </>
                        }
                        {!animeObject.isCompleted() && animeObject.hasFinishedAir() &&
                        <div className="btn-group mb-3" role="group" aria-label="First group" key={`progress-${animeObject.id}-complete-all`}>
                            <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => {
                                    animeListManager.bulkUpdateAnimeEPStatus(animeObject.id)
                                    setTick(tick + 1)
                                }}>Complete All</button>
                        </div>
                        }
                    </div>
                        
                </div>
            </div>
            </div>
            
        

        </div>
    );
};

export default AnimeContentComponent;

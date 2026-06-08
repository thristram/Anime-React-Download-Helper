'use client';

import React, { useEffect, useState, useContext, useRef } from 'react';
import { AppContext } from '@/AppContext';
import { Spinner, Alert } from 'react-bootstrap';
import { ensureAnimeDataLoaded } from '@/lib/appBootstrap';
import { toast } from 'react-toastify';
import downloadManager from '@/lib/DataManagers/DownloadManagr';
import AnimeDownloadFileComponent from './AnimeDownloadFile.component';

const AnimeDownloadFolderComponent = () => {
    const [tick, setTick] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [fileIds, setFileIds] = useState([]);
    const [pathIds, setPathIds] = useState([]);
    const { updateOutputText } = useContext(AppContext);
    const updateOutputTextRef = useRef(updateOutputText);
    updateOutputTextRef.current = updateOutputText;

    useEffect(() => {
        let cancelled = false;

        (async () => {
            setLoading(true);
            setError(null);
            try {
                await ensureAnimeDataLoaded();
                if (cancelled) return;

                await downloadManager.relistDownloadFolder();
                if (cancelled) return;
                setFileIds([...downloadManager.fileList]);
                setPathIds([...downloadManager.pathList]);
                updateOutputTextRef.current?.(downloadManager.generateDownloadCommands());
            } catch (err) {
                if (cancelled) return;
                console.error('Failed to load download folder view:', err);
                setError(err?.message || 'Failed to load download folder');
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        })();

        return () => { cancelled = true; };
    }, []);

    if (loading) {
        return (
            <div className="d-flex align-items-center gap-2 p-3">
                <Spinner animation="border" size="sm" />
                <span>Loading anime data and download folder...</span>
            </div>
        );
    }

    if (error) {
        return <Alert variant="danger">{error}</Alert>;
    }

    if (fileIds.length === 0) {
        return <Alert variant="info">No files found in download folder.</Alert>;
    }

    return (
        <div>
            <div className="mb-3 function-tab function-tab-3">
                
                <div className="row mb-0 mt-4" id="series-filter">
                    <div className="col-md-10 mb-1">

                        <div className="mb-3" style={{display: "inline-block"}} key={`series-year`} suppressHydrationWarning>
                            {pathIds.map((pathId) => {
                                const pathInfo = downloadManager.getPathById(pathId)
                                console.log("pathInfo: ", pathInfo)
                                if(!pathInfo.getDisplayName()) return null;
                                return (
                                    <div className="filter-header-group mr-3" key={pathInfo.pathId}>
                                        {pathInfo.exist ? (
                                                <span className="me-2 filter-header-success filter-header">
                                                    <i className="bi bi-check-circle-fill text-success mt--1"></i>&nbsp;&nbsp;{pathInfo.getDisplayName()}:{' (Online)'}
                                                </span>
                                                
                                            ) : (
                                                <span className="me-2 filter-header-danger filter-header">
                                                    <i className="bi bi-x-circle-fill text-danger"></i>&nbsp;&nbsp;{pathInfo.getDisplayName()}:{' (Offline)'}
                                                </span>
                                        )}
                                        
                                    </div>
                                );
                            })}
                        </div>   
                        
                          

                    </div>
                    <div className="col-md-2 text-end">
                        <button type="button" className="btn btn-primary btn-sm" onClick={async () => {
                            await downloadManager.markAllAsComplete();
                            toast.success('All episodes marked as completed');
                            setTick(tick + 1);
                        }}>Mark All as Completed</button>
                    </div> 
                </div>
            </div>
            <div key={tick}>
                {fileIds.map((fileId) => {
                    const file = downloadManager.getFileById(fileId);
                    if (!file) return null;
                    return <AnimeDownloadFileComponent fileId={fileId} key={fileId} />;
                })}
            </div>
        </div>
    );
};

export default AnimeDownloadFolderComponent;

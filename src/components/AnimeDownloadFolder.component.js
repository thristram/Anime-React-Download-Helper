'use client';

import React, { useEffect, useState, useContext, useRef } from 'react';
import { AppContext } from '@/AppContext';
import { Spinner, Alert, OverlayTrigger, Tooltip, Accordion, Form, Button, InputGroup } from 'react-bootstrap';
import { ensureAnimeDataLoaded } from '@/lib/appBootstrap';
import { toast } from 'react-toastify';
import { downloadManager, torrentManager } from '@/lib/DataManagers/DownloadManagr';
import AnimeDownloadFileComponent from './AnimeDownloadFile.component';
import AnimeTorrentFileComponent from './AnimeTorrentFile.component';
import userSettingsManager from '@/lib/DataManagers/UserSettingsManager';
import { UI_TAB } from '@/enum';

const AnimeDownloadFolderComponent = ({ type }) => {
    const [tick, setTick] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [fileIds, setFileIds] = useState([]);
    const [pathIds, setPathIds] = useState([]);
    const [rssUrl, setRssUrl] = useState(userSettingsManager.getSettingsByKey("torrentRSS"));
    const [rssUrlChanged, setRssUrlChanged] = useState(0);
    const [torrentStatusCount, setTorrentStatusCount] = useState({
        total: 0,
        selected: 0,
        unselected: 0,
    });
    const { updateOutputText } = useContext(AppContext);
    const updateOutputTextRef = useRef(updateOutputText);
    updateOutputTextRef.current = updateOutputText;

    const updateDownloadCommands = () => {
        if(type === UI_TAB.REVIEW_DOWNLOAD_FOLDER){
            updateOutputTextRef.current?.(downloadManager.generateDownloadCommands(";", false));
        } else if(type === UI_TAB.REVIEW_TORRENT_LINK){
            getTorrentStatusCount();
            updateOutputTextRef.current?.(torrentManager.generateDownloadCommands("\n", true));
        }
    }

    const handleRssUrlChange = (e) => {
        setRssUrl(e.target.value);
    }
    const fetchFromRssUrl = () => {
        setRssUrlChanged(rssUrlChanged + 1);
    }
    const getTorrentStatusCount = () => {
        
        if(type === UI_TAB.REVIEW_TORRENT_LINK){
            const total = torrentManager.fileList.length;
            const selected = torrentManager.fileList.filter(file => torrentManager.isFileSelected(file)).length;
            const unselected = total - selected;
            setTorrentStatusCount({
                total: total,
                selected: selected,
                unselected: unselected,
            });
        }
    }

    const getPathOnlineInfo = (showButton = false) => {
        if(type === UI_TAB.REVIEW_DOWNLOAD_FOLDER){
            return (
                <div className="mb-3 function-tab function-tab-3">
                
                <div className="row mb-0" id="series-filter">
                    <div className="col-md-10 mb-1">
                    
                        <div className="mb-3" style={{display: "inline-block"}} key={`series-year`} suppressHydrationWarning>
                            {pathIds.map((pathId) => {
                                const pathInfo = downloadManager.getPathById(pathId)
                                console.log("pathInfo: ", pathInfo)
                                if(!pathInfo.getDisplayName()) return null;
                                return (
                                    <OverlayTrigger 
                                        key={pathInfo.pathId}
                                        placement="top"
                                        overlay={<Tooltip data-bs-theme="dark">{pathInfo.path}</Tooltip>}
                                    >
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
                                    </OverlayTrigger>
                                );
                            })}
                        </div>   
   

                    </div>
                    {showButton && <div className="col-md-2 text-end">
                        <button type="button" className="btn btn-primary btn-sm" onClick={async () => {
                            await downloadManager.markAllAsComplete();
                            toast.success('All episodes marked as completed');
                            setTick(tick + 1);
                        }}>Mark All as Completed</button>
                    </div> }
                </div>
            </div>
            )
        } else if(type === UI_TAB.REVIEW_TORRENT_LINK){
            return null;
        }
        return userSettingsManager.getSettingsByKey("storagePath") + downloadManager.storagePathBase
    }
    

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            setError(null);
            
            try {
                await ensureAnimeDataLoaded();
                if (cancelled) return;
                console.log("type: " , type)
                if(type === UI_TAB.REVIEW_DOWNLOAD_FOLDER){
                    await downloadManager.relistDownloadFolder();
                    if (cancelled) return;
                    setFileIds([...downloadManager.fileList]);
                    setPathIds([...downloadManager.pathList]);
                    updateOutputTextRef.current?.(downloadManager.generateDownloadCommands(";", false));
                } else if(type === UI_TAB.REVIEW_TORRENT_LINK){
                    await torrentManager.getTorrentLinkList(rssUrl);
                    if (cancelled) return;
                    setFileIds([...torrentManager.fileList]);
                    
                    getTorrentStatusCount();
                    updateOutputTextRef.current?.(torrentManager.generateDownloadCommands("\n", true));
                }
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
    }, [type, rssUrlChanged]);

    if (loading) {
        return (
                <div className="d-flex align-items-center gap-2 p-3">
                    <Spinner animation="border" size="sm" />
                    <span>{type === UI_TAB.REVIEW_DOWNLOAD_FOLDER ? "Loading anime data and download folder..." : "Loading new episodes..."}</span>
                </div>
        );
    }

    if (error) {
        return <Alert variant="danger">{error}</Alert>;
    }

    if (fileIds.length === 0) {
        return (
            <div>
                { getPathOnlineInfo() }
                <Alert variant="info">{type === UI_TAB.REVIEW_DOWNLOAD_FOLDER ? "No files found in download folder." : "No new episodes found."}</Alert>
            </div>
    );
    } else 

    

    return (
        <div>
            {type === UI_TAB.REVIEW_TORRENT_LINK && <Form.Group controlId="formBasicEmail" className="mb-3">
                <Form.Label>RSS URL</Form.Label>
                <InputGroup>
                    <Form.Control type="text" placeholder="Enter RSS URL" value={rssUrl} onChange={handleRssUrlChange} />
                    <Button variant="primary" onClick={fetchFromRssUrl}>Fetch New Torrents</Button>
                </InputGroup>
            </Form.Group>}
            { getPathOnlineInfo(true) }
            <div data-selected={torrentStatusCount.selected} key={"torrent-status-count-" + torrentStatusCount.selected}>
                {type === UI_TAB.REVIEW_TORRENT_LINK && torrentStatusCount.selected === 0 && <div>
                    <Alert variant="info">No new torrents found.</Alert>
                </div>}
            </div>
            <div key={tick}>
                
                {fileIds.map((fileId) => {
                    const manager = (type === UI_TAB.REVIEW_DOWNLOAD_FOLDER) ? downloadManager : torrentManager;
                    const file = manager.getFileById(fileId);
                    if (!file) return null;
                    if(type === UI_TAB.REVIEW_TORRENT_LINK && !manager.isFileSelected(fileId)) return null;
                    return (type === UI_TAB.REVIEW_DOWNLOAD_FOLDER) ? <AnimeDownloadFileComponent fileId={fileId} key={fileId} /> : <AnimeTorrentFileComponent fileId={fileId} updateDownloadCommands={updateDownloadCommands} key={fileId} />;
                })}

                {type === UI_TAB.REVIEW_TORRENT_LINK && <Accordion defaultActiveKey="1">
                    <Accordion.Item eventKey="0" className="mt-3">
                        <Accordion.Header>
                            Downloaded Torrent&nbsp;<span id="new-torrent-count">{`(${torrentStatusCount.unselected}/${torrentStatusCount.total})`}</span>
                        </Accordion.Header>
                        <Accordion.Body>
                        {fileIds.map((fileId) => {
                            const manager = torrentManager;
                            const file = manager.getFileById(fileId);
                            if (!file) return null;
                            if(type === UI_TAB.REVIEW_TORRENT_LINK && manager.isFileSelected(fileId)) return null;
                            return (type === UI_TAB.REVIEW_DOWNLOAD_FOLDER) ? <AnimeDownloadFileComponent fileId={fileId} key={fileId} /> : <AnimeTorrentFileComponent fileId={fileId} updateDownloadCommands={updateDownloadCommands} key={fileId} />;
                        })}
                        </Accordion.Body>
                    </Accordion.Item>

                </Accordion>}
            </div>
        </div>
    );
};

export default AnimeDownloadFolderComponent;

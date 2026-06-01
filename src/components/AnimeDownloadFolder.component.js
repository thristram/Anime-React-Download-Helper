'use client';

import React, { useEffect, useState, useContext, useRef } from 'react';
import { AppContext } from '@/AppContext';
import { Spinner, Alert } from 'react-bootstrap';
import { ensureAnimeDataLoaded } from '@/lib/appBootstrap';
import downloadManager from '@/lib/DataManagers/DownloadManagr';
import AnimeDownloadFileComponent from './AnimeDownloadFile.component';

const AnimeDownloadFolderComponent = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [fileIds, setFileIds] = useState([]);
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
            {fileIds.map((fileId) => {
                const file = downloadManager.getFileById(fileId);
                if (!file) return null;
                return <AnimeDownloadFileComponent fileId={fileId} key={fileId} />;
            })}
        </div>
    );
};

export default AnimeDownloadFolderComponent;

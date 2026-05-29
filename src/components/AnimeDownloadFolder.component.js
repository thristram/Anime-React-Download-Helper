'use client';

import React, { useEffect, useState, useContext } from 'react';
import { AppContext } from '@/AppContext';
import { Spinner, Alert } from 'react-bootstrap';
import downloadManager from '@/lib/DataManagers/DownloadManagr';
import AnimeDownloadFileComponent from './AnimeDownloadFile.component';

const AnimeDownloadFolderComponent = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [fileIds, setFileIds] = useState([]);
    const {outputText, currentTab, updateOutputText, getPreviousTab } = useContext(AppContext);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            setLoading(true);
            setError(null);
            try {
                await downloadManager.relistDownloadFolder();
                if (cancelled) return;
                setFileIds([...downloadManager.fileList]);
                if (updateOutputText) {
                    updateOutputText(downloadManager.generateDownloadCommands());
                }
            } catch (err) {
                if (cancelled) return;
                console.error('Failed to list download folder:', err);
                setError(err?.message || 'Failed to list download folder');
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
                <span>Loading download folder...</span>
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

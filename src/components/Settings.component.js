'use client';

import React, { useMemo, useState } from 'react';
import { Form, Col, Button } from 'react-bootstrap';
import userSettingsManager from '@/lib/DataManagers/UserSettingsManager';
import { UI_SEASON_DISPLAY_TYPE } from '@/enum';
import { toast } from 'react-toastify';
import { Typeahead } from 'react-bootstrap-typeahead';
import { DEFAULT_SEASON_ID_LIST, DEFAULT_NAS_STORAGE_PATH, DEFAULT_LOCAL_STORAGE_PATH } from '@/defaults';

const SettingsComponent = () => {
    const [seasonIdList] = useState(DEFAULT_SEASON_ID_LIST);
    const [storagePathList] = useState(DEFAULT_NAS_STORAGE_PATH);
    const [sourcePathList] = useState(DEFAULT_LOCAL_STORAGE_PATH);
    const [selectedSeasonId, setSelectedSeasonId] = useState(userSettingsManager.getSettingsByKey('currentSeason'));
    const [storagePath, setStoragePath] = useState(userSettingsManager.getSettingsByKey('storagePath'));
    const [sourcePath, setSourcePath] = useState(userSettingsManager.getSettingsByKey('sourcePath'));

    const seasonOptions = useMemo(() => (
        seasonIdList.map((seasonId) => ({
            id: seasonId,
            label: userSettingsManager.getSeasonPathText(seasonId, UI_SEASON_DISPLAY_TYPE.TEXT),
        }))
    ), [seasonIdList]);

    const storagePathOptions = useMemo(() => (
        Object.values(storagePathList).map((path) => ({
            id: path,
            label: path,
        }))
    ), [storagePathList]);

    const sourcePathOptions = useMemo(() => (
        Object.values(sourcePathList).map((path) => ({
            id: path,
            label: path,
        }))
    ), [sourcePathList]);

    const [selectedSeason, setSelectedSeason] = useState(() => {
        const currentId = userSettingsManager.getSettingsByKey('currentSeason');
        if (!currentId) {
            return [];
        }
        return [{
            id: currentId,
            label: userSettingsManager.getSeasonPathText(currentId, UI_SEASON_DISPLAY_TYPE.TEXT),
        }];
    });
    
    const [selectedStoragePath, setSelectedStoragePath] = useState(() => {
        const currentPath = userSettingsManager.getSettingsByKey('storagePath');
        if (!currentPath) {
            return [];
        }
        return [{ id: currentPath, label: currentPath }];
    });

    const [selectedSourcePath, setSelectedSourcePath] = useState(() => {
        const currentPath = userSettingsManager.getSettingsByKey('sourcePath');
        if (!currentPath) {
            return [];
        }
        return [{ id: currentPath, label: currentPath }];
    });

    const handleSeasonChange = (selected) => {
        setSelectedSeason(selected);
        if (selected.length > 0) {
            setSelectedSeasonId(selected[0].id);
        }
    };
    
    const handleStoragePathChange = (selected) => {
        setSelectedStoragePath(selected);
        if (selected.length > 0) {
            setStoragePath(selected[0].id);
        }
    };
    const handleSourcePathChange = (selected) => {
        setSelectedSourcePath(selected);
        if (selected.length > 0) {
            setSourcePath(selected[0].id);
        }
    };
    const handleSaveSettings = () => {
        userSettingsManager.setLocalSettingsByKey('currentSeason', selectedSeasonId);
        userSettingsManager.setLocalSettingsByKey('storagePath', storagePath);
        userSettingsManager.setLocalSettingsByKey('sourcePath', sourcePath);
        toast.success('Settings saved successfully');
    }
    return (
        <div>
            <Form className="row g-3">
                <Col xs={12}>
                    <Form.Group controlId="current-season">
                        <Form.Label>Current Season</Form.Label>
                        
                        <Typeahead
                            id="current-season-typeahead"
                            labelKey="label"
                            options={seasonOptions}
                            selected={selectedSeason}
                            onChange={handleSeasonChange}
                            placeholder="Choose a season..."
                            clearButton
                        />
                    </Form.Group>
                </Col>
                <Col xs={12}>
                    <Form.Group controlId="current-storage-path">
                        <Form.Label>NAS Storage Path</Form.Label>
                        <Typeahead
                            id="current-storage-path-typeahead"
                            labelKey="label"
                            options={storagePathOptions}
                            selected={selectedStoragePath}
                            onChange={handleStoragePathChange}
                            placeholder="Choose a storage path..."
                            clearButton
                        />
                    </Form.Group>
                </Col>
                <Col xs={12}>
                    <Form.Group controlId="current-source-path">
                        <Form.Label>Local Download Path</Form.Label>
                        <Typeahead
                            id="current-source-path-typeahead"
                            labelKey="label"
                            options={sourcePathOptions}
                            selected={selectedSourcePath}
                            onChange={handleSourcePathChange}
                            placeholder="Choose a storage path..."
                            clearButton
                        />
                    </Form.Group>
                </Col>
                <Col xs={12}>
                    <Button variant="primary" onClick={handleSaveSettings}>
                        Save
                    </Button>
                </Col>
            </Form>
        </div>
    );
};

export default SettingsComponent;

'use client';

import React, { useState, useContext, useEffect } from 'react';
import { Modal, Button, Form, InputGroup, Row, Col } from 'react-bootstrap';
import { toast } from 'react-toastify';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import { AppContext } from '@/AppContext';
import { Typeahead } from 'react-bootstrap-typeahead';
import { DEFAULT_SUBTITLE_LIST } from '@/defaults';

const subtitleToSelectedOption = (subtitle) => {
    if (!subtitle) {
        return [];
    }
    const match = DEFAULT_SUBTITLE_LIST.find(
        (opt) => opt.label === subtitle || opt.id === subtitle
    );
    return match ? [match] : [{ id: subtitle, label: subtitle }];
};

const EditAnimeModalComponent = ({ show, onHide, animeId }) => {
    const { refreshAnimeList, updateOutputText } = useContext(AppContext);
    
    // Form state
    const [formData, setFormData] = useState({
        name: '',
        subtitle: '',
        imgUrl: '',
        downloadUrl: '',
        tmdbId: '',
        preferredFileName: '',
        preferredFolderPath: '',
        nsfwFolder: false,
        tmdbSeasonId: 1,
        tmdbEpisodeOffset: 0,
        searchKeywords: [{ keyword: '', offset: 0, isPreferred: false }]
    });
    const [selectedSubtitle, setSelectedSubtitle] = useState([]);

    // Load existing data when editing
    useEffect(() => {
        if (!show) {
            // Reset search keyword rows when modal closes so next open starts fresh
            setFormData(prev => ({
                ...prev,
                searchKeywords: [{ keyword: '', offset: 0, isPreferred: false }]
            }));
            setSelectedSubtitle([]);
            return;
        }

        let cancelled = false;
        if (animeId) {
            const anime = animeListManager.getAnime(animeId);
            if (anime) {
                updateForm(anime);
                (async () => {
                    try {
                        const keywords = await anime.fetchAnimeKeywords();
                        if (cancelled) return;
                        const fetched = Array.isArray(keywords) ? keywords : [];
                        const rows = fetched.length > 0
                            ? fetched.map(k => ({
                                keyword: (k && typeof k === 'object') ? (k.keyword || '') : String(k ?? ''),
                                offset: (k && typeof k === 'object') ? (k.offset ?? 0) : 0,
                                isPreferred: (k && typeof k === 'object') ? !!k.isPreferred : false
                            }))
                            : [{ keyword: '', offset: 0, isPreferred: false }];
                        setFormData(prev => ({ ...prev, searchKeywords: rows }));
                    } catch (err) {
                        console.error('Failed to fetch anime keywords:', err);
                    }
                })();
            }
        } else {
            // Reset form for new anime
            updateForm();
        }

        return () => { cancelled = true; };
    }, [animeId, show]);

    const handleSubtitleChange = (selected) => {
        setSelectedSubtitle(selected);
        setFormData(prev => ({
            ...prev,
            subtitle: selected.length > 0 ? selected[0].label : ''
        }));
    };

    const handleSubtitleInputChange = (text) => {
        setFormData(prev => ({ ...prev, subtitle: text }));
        if (!text) {
            setSelectedSubtitle([]);
        }
    };

    // Handle input changes
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        const nextValue = type === 'checkbox' ? checked : value;
        console.log("handleInputChange: " + name + " " + nextValue);
        setFormData(prev => ({
            ...prev,
            [name]: nextValue
        }));
    };

    // Handle search keyword row changes
    const handleSearchKeywordChange = (index, field, value) => {
        setFormData(prev => {
            const updated = [...prev.searchKeywords];
            let nextValue = value;
            if (field === 'offset') {
                nextValue = value === '' ? '' : Number(value);
            } else if (field === 'isPreferred') {
                nextValue = !!value;
            }
            updated[index] = {
                ...updated[index],
                [field]: nextValue
            };
            return { ...prev, searchKeywords: updated };
        });
    };

    const addSearchKeywordRow = () => {
        setFormData(prev => ({
            ...prev,
            searchKeywords: [...prev.searchKeywords, { keyword: '', offset: 0, isPreferred: false }]
        }));
    };

    const removeSearchKeywordRow = (index) => {
        setFormData(prev => ({
            ...prev,
            searchKeywords: prev.searchKeywords.filter((_, i) => i !== index)
        }));
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();

        // if (!formData.subtitle?.trim()) {
        //     toast.error('Subtitle is required');
        //     return;
        // }
        
        const animeData = {
            subtitle: formData.subtitle,
            imgUrl: formData.imgUrl,
            downloadUrl: formData.downloadUrl,
            tmdbId: formData.tmdbId,
            preferredFileName: formData.preferredFileName,
            preferredFolderPath: formData.preferredFolderPath,
            tmdbSeasonId: formData.tmdbSeasonId,
            tmdbEpisodeOffset: formData.tmdbEpisodeOffset,
            nsfwFolder: formData.nsfwFolder,
            searchKeywords: formData.searchKeywords
                .filter(row => row.keyword && row.keyword.trim() !== '')
                .map(row => ({
                    keyword: row.keyword.trim(),
                    offset: Number(row.offset) || 0,
                    isPreferred: !!row.isPreferred
                })),
        };

        if (animeId) {
            // Update existing anime
            let result = await animeListManager.updateAnimeFromFormData(animeId, animeData);
            console.log(animeData);
            if(result.success){
                toast.success('Successfully updated anime');
            } else {
                toast.error(result.message);
            }
        } else {
            // Add new anime
            let result = await animeListManager.addAnimeFromFormData(animeData);
            if(result.success){
                toast.success('Successfully added anime');
            } else {
                toast.error(result.message);
            }
        }
        refreshAnimeList();
        // Close modal
        onHide();
    };

    const updateForm = (anime) => {
        const existingKeywords = anime && Array.isArray(anime.searchKeywords) && anime.searchKeywords.length > 0
            ? anime.searchKeywords.map(k => ({
                keyword: k.keyword || '',
                offset: k.offset ?? 0,
                isPreferred: !!k.isPreferred
            }))
            : [{ keyword: '', offset: 0, isPreferred: false }];
        const subtitle = anime ? (anime.subtitle || '') : '';
        setSelectedSubtitle(subtitleToSelectedOption(subtitle));
        setFormData({
            name: anime ? (anime.getDisplayName() || '') : '',
            subtitle,
            imgUrl: anime ? (anime.imgUrl || '') : '',
            downloadUrl: anime ? (anime.downloadUrl || '') : '',
            tmdbId: anime ? (anime.tmdbId || '') : '',
            tmdbSeasonId: anime ? (anime.tmdbSeasonId || 1) : 1,
            tmdbEpisodeOffset: anime ? (anime.tmdbEpisodeOffset || 0) : 0,
            preferredFileName: anime ? (anime.preferredFileName || '') : '',
            preferredFolderPath: anime ? (anime.preferredFolderPath || '') : '',
            nsfwFolder: anime ? (anime.nsfwFolder || false) : false,
            searchKeywords: existingKeywords
        });
    }
    const handleDelete = async () => {
        let result = await animeListManager.deleteAnimeFromCollection(animeId);
        if(result.success){
            toast.success('Successfully deleted anime');
        } else {
            toast.error(result.message);
        }
        refreshAnimeList();
        onHide();
    };

    

    return (
        
            <Modal show={show} onHide={onHide} centered size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>{animeId ? formData.name : "New Anime"}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                <Form id="newAnimeModal">
                    <Row>
                        <Col xs={8}>
                            <Form.Group className="mb-3" controlId="new-anime-download-url">
                                <Form.Label>Download URL:</Form.Label>
                                <Form.Control 
                                type="url" 
                                placeholder="Please enter the download URL" 
                                name="downloadUrl"
                                value={formData.downloadUrl}
                                onChange={handleInputChange}
                                required
                                />
                            </Form.Group>
                        </Col>
                        <Col xs={4}>
                            <Form.Group className="mb-3" controlId="new-anime-subtitle">
                                <Form.Label>Subtitle:</Form.Label>
                                <Typeahead
                                    id="new-anime-subtitle-typeahead"
                                    labelKey="label"
                                    options={DEFAULT_SUBTITLE_LIST}
                                    selected={selectedSubtitle}
                                    onChange={handleSubtitleChange}
                                    onInputChange={handleSubtitleInputChange}
                                    filterBy={(option, { text }) => {
                                        const query = text.toLowerCase().trim();
                                        if (!query) {
                                            return true;
                                        }
                                        const label = (option.label || '').toLowerCase();
                                        const searchQuery = (option.query || '').toLowerCase();
                                        return label.includes(query) || searchQuery.includes(query);
                                    }}
                                    allowNew
                                    newSelectionPrefix="Add: "
                                    placeholder="Please enter the subtitle"
                                    clearButton
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                    {!animeId && <Form.Group className="mb-3" controlId="new-anime-cover-url">
                        <Form.Label>Cover URL:</Form.Label>
                        <Form.Control 
                        type="url" 
                        placeholder="Please enter the cover URL" 
                        name="imgUrl"
                        value={formData.imgUrl}
                        onChange={handleInputChange}
                        required
                        />
                    </Form.Group>}
                    <Row>
                        <Col xs={4}>
                            <Form.Group className="mb-3" controlId="new-anime-tmdb-id">
                                <Form.Label>TMDB ID:</Form.Label>
                                <InputGroup>
                                    <Form.Control 
                                    type="text" 
                                    placeholder="Please enter the TMDB ID" 
                                    name="tmdbId"
                                    value={formData.tmdbId}
                                    onChange={handleInputChange}
                                    required
                                    />
                                    {formData.tmdbId && (
                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={() => window.open(animeListManager.getAnime(animeId).getTmdbUrl(formData.tmdbId), '_blank', 'noopener,noreferrer')}
                                            title="Open on TMDB"
                                        >
                                            Open
                                        </Button>
                                    )}
                                </InputGroup>
                            </Form.Group>
                        </Col>
                        <Col xs={4}>
                            <Form.Group className="mb-3" controlId="new-tmdb-season-id">
                                <Form.Label>BGM - TMDB Offset</Form.Label>
                                <Form.Control 
                                type="text" 
                                placeholder="TMDBEpisodeOffset" 
                                name="tmdbEpisodeOffset"
                                value={formData.tmdbEpisodeOffset}
                                onChange={handleInputChange}
                                />
                            </Form.Group>
                        </Col>
                        <Col xs={4}>
                            <Form.Group className="mb-3" controlId="new-tmdb-season-id">
                                <Form.Label>TMDB Season:</Form.Label>
                                <Form.Control 
                                type="text" 
                                placeholder="TMDBSeason" 
                                name="tmdbSeasonId"
                                value={formData.tmdbSeasonId}
                                onChange={handleInputChange}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                    <Row>
                        <Col xs={5}>
                            <Form.Group className="mb-3" controlId="new-anime-preferred-file-name">
                                <Form.Label>Preferred File Name:</Form.Label>
                                <Form.Control 
                                type="text" 
                                placeholder={animeId ? animeListManager.getAnime(animeId).tmdbOriginalName : 'Please enter your preferred file name'}
                                name="preferredFileName"
                                value={formData.preferredFileName}
                                onChange={handleInputChange}
                                />
                            </Form.Group>
                        </Col>
                        <Col xs={5}>
                            <Form.Group className="mb-3" controlId="new-anime-preferred-folder-path">
                                <Form.Label>Preferred Folder Path:</Form.Label>
                                <Form.Control 
                                type="text" 
                                placeholder="Please enter your preferred folder path" 
                                name="preferredFolderPath"
                                value={formData.preferredFolderPath}
                                onChange={handleInputChange}
                                />
                            </Form.Group>
                        </Col>

                        <Col xs={2} className="d-flex align-items-center">
                            <Form.Check
                                className="mt-3"
                                label="NSFW"
                                type="checkbox"
                                name="nsfwFolder"
                                checked={!!formData.nsfwFolder}
                                onChange={handleInputChange}
                            />
                        </Col>
                    </Row>
                    <Form.Group className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <Form.Label className="mb-0">Search Keywords:</Form.Label>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={addSearchKeywordRow}
                                title="Add keyword"
                            >
                                +
                            </Button>
                        </div>
                        {formData.searchKeywords.map((row, index) => (
                            <Row key={index} className="mb-2">
                                <Col xs={7}>
                                    <Form.Control
                                        type="text"
                                        placeholder="Keyword"
                                        value={row.keyword}
                                        onChange={(e) => handleSearchKeywordChange(index, 'keyword', e.target.value)}
                                    />
                                </Col>
                                <Col xs={2}>
                                    <Form.Control
                                        type="number"
                                        placeholder="Offset"
                                        value={row.offset}
                                        onChange={(e) => handleSearchKeywordChange(index, 'offset', e.target.value)}
                                    />
                                </Col>
                                <Col xs={2} className="d-flex align-items-center">
                                    <Form.Check
                                        type="checkbox"
                                        id={`search-keyword-preferred-${index}`}
                                        label="Preferred"
                                        checked={!!row.isPreferred}
                                        onChange={(e) => handleSearchKeywordChange(index, 'isPreferred', e.target.checked)}
                                        title="Preferred"
                                    />
                                </Col>
                                <Col xs={1} className="d-flex align-items-center justify-content-end py-2 pt-1">
                                    <Button
                                        variant="outline-danger"
                                        size="sm"
                                        onClick={() => removeSearchKeywordRow(index)}
                                        disabled={formData.searchKeywords.length === 1}
                                        title="Remove keyword"
                                    >
                                        &times;
                                    </Button>
                                </Col>
                            </Row>
                        ))}
                    </Form.Group>
                    
                </Form>
                    
                </Modal.Body>
                <Modal.Footer className="d-flex justify-content-between w-100">
                        <button 
                            type="button" 
                            className="btn btn-outline-danger" 
                            style={{display: animeId ? "block" : "none"}}
                            onClick={handleDelete}
                        >
                            Delete Anime
                        </button>
                        <button type="button" className="btn btn-secondary ms-auto" onClick={onHide}>Close</button>
                        <button 
                            type="submit" 
                            className="btn btn-primary" 
                            form="newAnimeModal"
                            onClick={handleSubmit}
                        >
                            {animeId ? "Update Anime" : "Add Anime"}
                        </button>
                </Modal.Footer>
            </Modal>
            
 
    );
};

export default EditAnimeModalComponent;

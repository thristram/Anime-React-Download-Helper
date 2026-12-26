'use client';

import React, { useState, useContext, useEffect } from 'react';
import { Modal, Button, Form, InputGroup, Row, Col, ListGroup, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import httpClient from '@/lib/HTTPClient';
import { AppContext } from '@/AppContext';
import { Typeahead } from 'react-bootstrap-typeahead';
import { DEFAULT_SUBTITLE_LIST } from '@/defaults';

const subtitleToSelectedOption = (subtitle) => {
    if (!subtitle) return [];
    const match = DEFAULT_SUBTITLE_LIST.find(
        (opt) => opt.label === subtitle || opt.id === subtitle
    );
    return match ? [match] : [{ id: subtitle, label: subtitle }];
};

const EditAnimeModalComponent = ({ show, onHide, animeId }) => {
    const { refreshAnimeList } = useContext(AppContext);

    const [formData, setFormData] = useState({
        aksSubjectId: '',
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
        searchKeywords: [{ keyword: '', offset: 0, isPreferred: false }],
    });
    const [selectedSubtitle, setSelectedSubtitle] = useState([]);

    // AKS search state for adding new anime
    const [aksQuery, setAksQuery] = useState('');
    const [aksResults, setAksResults] = useState([]);
    const [aksSearching, setAksSearching] = useState(false);

    useEffect(() => {
        if (!show) {
            setFormData((prev) => ({
                ...prev,
                aksSubjectId: '',
                searchKeywords: [{ keyword: '', offset: 0, isPreferred: false }],
            }));
            setSelectedSubtitle([]);
            setAksQuery('');
            setAksResults([]);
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
                            ? fetched.map((k) => ({
                                keyword: (k && typeof k === 'object') ? (k.keyword || '') : String(k ?? ''),
                                offset: (k && typeof k === 'object') ? (k.offset ?? 0) : 0,
                                isPreferred: (k && typeof k === 'object') ? !!k.isPreferred : false,
                            }))
                            : [{ keyword: '', offset: 0, isPreferred: false }];
                        setFormData((prev) => ({ ...prev, searchKeywords: rows }));
                    } catch (err) {
                        console.error('Failed to fetch anime keywords:', err);
                    }
                })();
            }
        } else {
            updateForm();
        }

        return () => { cancelled = true; };
    }, [animeId, show]);

    const handleAksSearch = async () => {
        const q = aksQuery.trim();
        if (!q) return;
        setAksSearching(true);
        try {
            const items = await httpClient.searchAnime(q, 10);
            setAksResults(items);
            if (items.length === 0) toast.info('No anime found in AKS');
        } catch (err) {
            toast.error(`AKS search failed: ${err.message}`);
        } finally {
            setAksSearching(false);
        }
    };

    const handleSelectAksResult = (item) => {
        setFormData((prev) => ({
            ...prev,
            aksSubjectId: item.id,
            name: item.displayName || item.localizedName || item.originalName || '',
            imgUrl: item.images || '',
            tmdbId: item.tmdbId || prev.tmdbId,
            tmdbSeasonId: item.tmdbSeasonId ?? prev.tmdbSeasonId,
            tmdbEpisodeOffset: item.tmdbEpisodeOffset ?? prev.tmdbEpisodeOffset,
            downloadUrl: item.externalLinks?.mikanani || prev.downloadUrl,
        }));
        setAksResults([]);
    };

    const handleSubtitleChange = (selected) => {
        setSelectedSubtitle(selected);
        setFormData((prev) => ({
            ...prev,
            subtitle: selected.length > 0 ? selected[0].label : '',
        }));
    };

    const handleSubtitleInputChange = (text) => {
        setFormData((prev) => ({ ...prev, subtitle: text }));
        if (!text) setSelectedSubtitle([]);
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleSearchKeywordChange = (index, field, value) => {
        setFormData((prev) => {
            const updated = [...prev.searchKeywords];
            let nextValue = value;
            if (field === 'offset') nextValue = value === '' ? '' : Number(value);
            else if (field === 'isPreferred') nextValue = !!value;
            updated[index] = { ...updated[index], [field]: nextValue };
            return { ...prev, searchKeywords: updated };
        });
    };

    const addSearchKeywordRow = () => {
        setFormData((prev) => ({
            ...prev,
            searchKeywords: [...prev.searchKeywords, { keyword: '', offset: 0, isPreferred: false }],
        }));
    };

    const removeSearchKeywordRow = (index) => {
        setFormData((prev) => ({
            ...prev,
            searchKeywords: prev.searchKeywords.filter((_, i) => i !== index),
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const animeData = {
            aksSubjectId: formData.aksSubjectId,
            subtitle: formData.subtitle,
            downloadUrl: formData.downloadUrl,
            tmdbId: formData.tmdbId,
            preferredFileName: formData.preferredFileName,
            preferredFolderPath: formData.preferredFolderPath,
            tmdbSeasonId: formData.tmdbSeasonId,
            tmdbEpisodeOffset: formData.tmdbEpisodeOffset,
            nsfwFolder: formData.nsfwFolder,
            searchKeywords: formData.searchKeywords
                .filter((row) => row.keyword && row.keyword.trim() !== '')
                .map((row) => ({
                    keyword: row.keyword.trim(),
                    offset: Number(row.offset) || 0,
                    isPreferred: !!row.isPreferred,
                })),
        };

        if (animeId) {
            const result = await animeListManager.updateAnimeFromFormData(animeId, animeData);
            if (result.success) toast.success('Successfully updated anime');
            else toast.error(result.message);
        } else {
            const result = await animeListManager.addAnimeFromFormData(animeData);
            if (result.success) toast.success('Successfully added anime');
            else toast.error(result.message);
        }
        refreshAnimeList();
        onHide();
    };

    const updateForm = (anime) => {
        const existingKeywords = anime && Array.isArray(anime.searchKeywords) && anime.searchKeywords.length > 0
            ? anime.searchKeywords.map((k) => ({
                keyword: k.keyword || '',
                offset: k.offset ?? 0,
                isPreferred: !!k.isPreferred,
            }))
            : [{ keyword: '', offset: 0, isPreferred: false }];
        const subtitle = anime ? (anime.subtitle || '') : '';
        setSelectedSubtitle(subtitleToSelectedOption(subtitle));
        setFormData({
            aksSubjectId: anime ? (anime.id || '') : '',
            name: anime ? (anime.getDisplayName() || '') : '',
            subtitle,
            imgUrl: anime ? (anime.imgUrl || '') : '',
            downloadUrl: anime ? (anime.downloadUrl || '') : '',
            tmdbId: anime ? (anime.tmdbId || '') : '',
            tmdbSeasonId: anime ? (anime.tmdbSeasonId ?? 1) : 1,
            tmdbEpisodeOffset: anime ? (anime.tmdbEpisodeOffset ?? 0) : 0,
            preferredFileName: anime ? (anime.preferredFileName || '') : '',
            preferredFolderPath: anime ? (anime.preferredFolderPath || '') : '',
            nsfwFolder: anime ? Boolean(anime.nsfwFolder) : false,
            searchKeywords: existingKeywords,
        });
    };

    const handleDelete = async () => {
        const result = await animeListManager.deleteAnimeFromCollection(animeId);
        if (result.success) toast.success('Successfully deleted anime');
        else toast.error(result.message);
        refreshAnimeList();
        onHide();
    };

    const openTmdbUrl = () => {
        const url = animeId
            ? animeListManager.getAnime(animeId)?.getTmdbUrl(formData.tmdbId)
            : `https://www.themoviedb.org/tv/${formData.tmdbId}`;
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
    };

    return (
        <Modal show={show} onHide={onHide} centered size="lg">
            <Modal.Header closeButton>
                <Modal.Title>{animeId ? formData.name : (formData.name || 'New Anime')}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form id="newAnimeModal">
                    {!animeId && (
                        <Form.Group className="mb-3" controlId="aks-anime-search">
                            <Form.Label>Search Anime (AKS):</Form.Label>
                            <InputGroup>
                                <Form.Control
                                    type="text"
                                    placeholder="Search Chinese, Japanese, or English title..."
                                    value={aksQuery}
                                    onChange={(e) => setAksQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAksSearch();
                                        }
                                    }}
                                />
                                <Button variant="primary" onClick={handleAksSearch} disabled={aksSearching}>
                                    {aksSearching ? <Spinner size="sm" animation="border" /> : 'Search'}
                                </Button>
                            </InputGroup>
                            {formData.aksSubjectId && (
                                <div className="d-flex align-items-center gap-2 mt-2 p-2 border rounded bg-light">
                                    {formData.imgUrl && (
                                        <img src={formData.imgUrl} alt={formData.name} style={{ width: 40, height: 56, objectFit: 'cover' }} className="rounded" />
                                    )}
                                    <div>
                                        <div className="fw-semibold">{formData.name}</div>
                                        <small className="text-muted">{formData.aksSubjectId}</small>
                                    </div>
                                </div>
                            )}
                            {aksResults.length > 0 && (
                                <ListGroup className="mt-2" style={{ maxHeight: 240, overflowY: 'auto' }}>
                                    {aksResults.map((item) => (
                                        <ListGroup.Item
                                            key={item.id}
                                            action
                                            onClick={() => handleSelectAksResult(item)}
                                            className="d-flex align-items-center gap-2"
                                        >
                                            {item.images && (
                                                <img src={item.images} alt={item.displayName} style={{ width: 32, height: 44, objectFit: 'cover' }} className="rounded" />
                                            )}
                                            <div className="flex-grow-1">
                                                <div className="fw-semibold">{item.displayName || item.originalName}</div>
                                                <small className="text-muted">
                                                    {item.originalName} · {item.format} · {item.airDate || 'TBA'} ({item.searchSource})
                                                </small>
                                            </div>
                                        </ListGroup.Item>
                                    ))}
                                </ListGroup>
                            )}
                        </Form.Group>
                    )}

                    <Row>
                        <Col xs={8}>
                            <Form.Group className="mb-3" controlId="new-anime-download-url">
                                <Form.Label>Download URL (Mikanani):</Form.Label>
                                <Form.Control
                                    type="url"
                                    placeholder="https://mikanani.me/Home/Bangumi/..."
                                    name="downloadUrl"
                                    value={formData.downloadUrl}
                                    onChange={handleInputChange}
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
                                        if (!query) return true;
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
                                    />
                                    {formData.tmdbId && (
                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={openTmdbUrl}
                                            title="Open on TMDB"
                                        >
                                            Open
                                        </Button>
                                    )}
                                </InputGroup>
                            </Form.Group>
                        </Col>
                        <Col xs={4}>
                            <Form.Group className="mb-3" controlId="new-tmdb-offset">
                                <Form.Label>AKS - TMDB Offset</Form.Label>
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
                                    placeholder={animeId ? animeListManager.getAnime(animeId)?.tmdbOriginalName : 'Please enter your preferred file name'}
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
                            <Button variant="outline-primary" size="sm" onClick={addSearchKeywordRow} title="Add keyword">+</Button>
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
                    style={{ display: animeId ? 'block' : 'none' }}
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
                    {animeId ? 'Update Anime' : 'Add Anime'}
                </button>
            </Modal.Footer>
        </Modal>
    );
};

export default EditAnimeModalComponent;

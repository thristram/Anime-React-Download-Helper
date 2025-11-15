'use client';

import React, { useState, useContext, useEffect } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import animeListManager from '@/lib/AnimeListManager';
import { AppContext } from '@/AppContext';

const EditAnimeModalComponent = ({ show, onHide, animeId }) => {
    const { refreshAnimeList, updateOutputText } = useContext(AppContext);
    
    // Form state
    const [formData, setFormData] = useState({
        name: '',
        subtitle: '',
        imgUrl: '',
        downloadUrl: ''
    });

    // Load existing data when editing
    useEffect(() => {
        if (animeId) {
            const anime = animeListManager.getAnime(animeId);
            if (anime) {
                updateForm(anime);
            }
        } else {
            // Reset form for new anime
            updateForm()
        }
    }, [animeId]);

    // Handle input changes
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        console.log("handleInputChange: " + name + " " + value);
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const animeData = {
            subtitle: formData.subtitle,
            imgUrl: formData.imgUrl,
            downloadUrl: formData.downloadUrl
        };

        if (animeId) {
            // Update existing anime
            let result = await animeListManager.updateAnimeFromFormData(animeId, animeData);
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
        setFormData({
            name: anime ? (anime.getDisplayName() || '') : '',
            subtitle: anime ? (anime.subtitle || '') : '',
            imgUrl: anime ? (anime.imgUrl || '') : '',
            downloadUrl: anime ? (anime.downloadUrl || '') : ''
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
        
            <Modal show={show} onHide={onHide} centered>
                <Modal.Header closeButton>
                    <Modal.Title>{animeId ? formData.name : "New Anime"}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                <Form id="newAnimeModal">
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
                    <Form.Group className="mb-3" controlId="new-anime-subtitle">
                        <Form.Label>Subtitle:</Form.Label>
                        <Form.Control 
                        type="text" 
                        placeholder="Please enter the subtitle" 
                        name="subtitle"
                        value={formData.subtitle}
                        onChange={handleInputChange}
                        required
                        />
                    </Form.Group>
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

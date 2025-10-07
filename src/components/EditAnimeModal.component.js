import React, { useState, useContext, useEffect } from 'react';
import { toast } from 'react-toastify';
import animeListManager from '@/lib/AnimeListManager';
import { AppContext } from '@/AppContext';

const EditAnimeModalComponent = () => {
    const { animeIdForEdit, refreshAnimeList, updateOutputText, updateIdForEdit } = useContext(AppContext);
    
    // Form state
    const [formData, setFormData] = useState({
        name: '',
        startDate: '',
        totalEps: 0,
        epsOffset: 0,
        subtitle: '',
        imgUrl: '',
        downloadUrl: ''
    });

    // Load existing data when editing
    useEffect(() => {
        if (animeIdForEdit) {
            const anime = animeListManager.getAnime(animeIdForEdit);
            if (anime) {
                setFormData({
                    name: anime.name || '',
                    startDate: anime.startDate ? new Date(anime.startDate).toISOString().split('T')[0] : '',
                    totalEps: anime.totalEps || 0,
                    epsOffset: anime.epsOffset || 0,
                    subtitle: anime.subtitle || '',
                    imgUrl: anime.imgUrl || '',
                    downloadUrl: anime.downloadUrl || ''
                });
            }
        } else {
            // Reset form for new anime
            setFormData({
                name: '',
                startDate: '',
                totalEps: 0,
                epsOffset: 0,
                subtitle: '',
                imgUrl: '',
                downloadUrl: ''
            });
        }
    }, [animeIdForEdit]);

    // Handle input changes
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle form submission
    const handleSubmit = (e) => {
        e.preventDefault();
        
        const animeData = {
            name: formData.name,
            startDate: new Date(formData.startDate),
            totalEps: parseInt(formData.totalEps),
            epsOffset: parseInt(formData.epsOffset),
            subtitle: formData.subtitle,
            imgUrl: formData.imgUrl,
            downloadUrl: formData.downloadUrl
        };

        if (animeIdForEdit) {
            // Update existing anime
            animeListManager.updateAnime(animeIdForEdit, animeData);
        } else {
            // Add new anime
            animeListManager.addAnime(animeData);
        }
        refreshAnimeList();
        updateOutputText(animeListManager.exportSaveData())
        // Close modal
        hideModal();
        toast.success(`Successfully ${animeIdForEdit ? 'updated' : 'added'} anime`);
    };
    const handleDelete = () => {
        animeListManager.deleteAnime(animeIdForEdit);
        refreshAnimeList();
        updateOutputText(animeListManager.exportSaveData())
        hideModal();
        toast.success('Successfully deleted anime');
    };

    const hideModal = () => {
        const modal = document.getElementById('newAnimeModal');
        const modalInstance = bootstrap.Modal.getInstance(modal);
        modalInstance.hide();
        setTimeout(() => {
            updateIdForEdit("");
        }, 500);
    };

    return (
        <div>
            <div className="modal fade" id="newAnimeModal" tabIndex="-1" aria-labelledby="newAnimeModal" aria-hidden="true">
                <div className="modal-dialog">
                    <div className="modal-content">
                    <div className="modal-header">
                        <h1 className="modal-title fs-5" id="exampleModalLabel">{animeIdForEdit ? "Edit Anime" : "New Anime"}</h1>
                        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div className="modal-body">
                        <form className="row g-3" onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label htmlFor="new-anime-name" className="col-form-label">Name:</label>
                            <input 
                                type="text" 
                                className="form-control" 
                                id="new-anime-name" 
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                required
                            />
                        </div>
                        <div className="row mb-0">
                            <div className="col-md-4">
                            <label htmlFor="new-anime-date" className="col-form-label">Air Date:</label>
                            <input 
                                type="date" 
                                className="form-control" 
                                id="new-anime-date" 
                                name="startDate"
                                value={formData.startDate}
                                onChange={handleInputChange}
                                required
                            />
                            </div>
                            <div className="col-md-4">
                            <label htmlFor="new-anime-total-episodes" className="col-form-label">Total Episodes:</label>
                            <input 
                                type="number" 
                                className="form-control" 
                                id="new-anime-total-episodes" 
                                name="totalEps"
                                value={formData.totalEps}
                                onChange={handleInputChange}
                                min="1"
                                required
                            />
                            </div>
                            <div className="col-md-4">
                            <label htmlFor="new-anime-episode-offset" className="col-form-label">Starts From:</label>
                            <input 
                                type="number" 
                                className="form-control" 
                                id="new-anime-episode-offset" 
                                name="epsOffset"
                                value={formData.epsOffset}
                                onChange={handleInputChange}
                                min="0"
                            />
                            </div>
                        </div>
                        <div className="mb-0">
                            <label htmlFor="new-anime-subtitle" className="col-form-label">Subtitle:</label>
                            <input 
                                type="text" 
                                className="form-control" 
                                id="new-anime-subtitle" 
                                name="subtitle"
                                value={formData.subtitle}
                                onChange={handleInputChange}
                            />
                        </div>
                        <div className="mb-0">
                            <label htmlFor="new-anime-cover-url" className="col-form-label">Cover URL:</label>
                            <input 
                                type="url" 
                                className="form-control" 
                                id="new-anime-cover-url" 
                                name="imgUrl"
                                value={formData.imgUrl}
                                onChange={handleInputChange}
                            />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="new-anime-download-url" className="col-form-label">Download URL:</label>
                            <input 
                                type="url" 
                                className="form-control" 
                                id="new-anime-download-url" 
                                name="downloadUrl"
                                value={formData.downloadUrl}
                                onChange={handleInputChange}
                            />
                        </div>
                        
                        
                        </form>
                    </div>
                    <div className="modal-footer d-flex justify-content-between w-100">
                        <button 
                            type="button" 
                            className="btn btn-outline-danger" 
                            style={{display: animeIdForEdit ? "block" : "none"}}
                            onClick={handleDelete}
                        >
                            Delete Anime
                        </button>
                        <button type="button" className="btn btn-secondary ms-auto" data-bs-dismiss="modal">Close</button>
                        <button 
                            type="submit" 
                            className="btn btn-primary" 
                            form="newAnimeModal"
                            onClick={handleSubmit}
                        >
                            {animeIdForEdit ? "Update Anime" : "Add Anime"}
                        </button>
                    </div>
                    </div>
                </div>
            </div>
        </div>    
    );
};

export default EditAnimeModalComponent;

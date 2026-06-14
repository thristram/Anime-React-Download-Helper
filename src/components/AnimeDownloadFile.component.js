'use client';

import React, { useState, useContext } from 'react';
import { toast } from 'react-toastify';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import { downloadManager } from '@/lib/DataManagers/DownloadManagr';
import AnimeDownloadFile from '@/lib/DataTypes/AnimeDownloadFile';
import { AppContext, useAnimeDataReady  } from '@/AppContext';

import { Button, Tooltip, OverlayTrigger, Accordion, Card, useAccordionButton, Table } from 'react-bootstrap';
import AnimeContentProgressBarComponent from '@/components/AnimeContentProgressBar.component';

const CustomToggle = ({ children, eventKey }) => {
    
    const decoratedOnClick = useAccordionButton(eventKey, () =>
      console.log('totally custom!'),
    );
  
    return (
      <button
        className="btn btn-sm btn-outline-primary justify-content-end align-items-end float-end"
        type="button"
        onClick={decoratedOnClick}
      >
        {children}
      </button>
    );
  }
const copyTextToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    console.log('Text copied to clipboard successfully!' + text);
}
const getMarkCompletedButtonStyle = (episodeObject, preferred) => {
    console.log("getMarkCompletedButtonStyle: ", episodeObject.isCompleted(), preferred);
    // return "outline-primary btn-sm";
    if(episodeObject.isCompleted()){
        switch(Number(episodeObject.status)){
            case 1: return "primary";
            case 2: return "success";
            case 3: return "success";
            case 4: return "warning";
            default: return "outline-secondary";
        }
        return preferred ? "primary" : "warning";
    }   else {
        return preferred ? "outline-primary" : "outline-warning";
    }
    return "outline-primary btn-sm";
}
const AnimeDownloadFileComponent = (fileId) => {
    const [tick, setTick] = useState(0);
    if(!fileId) return null;
    let fileObject = downloadManager.getFileById(fileId.fileId);
    console.log(fileObject);
    if(!fileObject) return null;
    let animeObject = animeListManager.getAnime(fileObject.animeId);
    if(!animeObject) return null;
    let episodeObject = animeObject.episodesManager ? animeObject.episodesManager.getEpById(Number(fileObject.episodeId)) : null;
    
    return (
        
        <Accordion defaultActiveKey="0">
            
            <Card>
                <Card.Header>
                    <div className="row align-items-center">
                        <div className="col-auto d-flex align-items-center" style={{ width: "30px"}}>
                            <i className={fileObject.isReady() ? "bi bi-check-circle-fill text-success" : "bi bi-x-circle-fill text-danger"}></i>
                        </div>
                        <div className="col-auto d-flex align-items-center">
                            <div 
                                className="rounded-2"
                                style={{ width: "60px", height: "60px", backgroundImage: `url(${animeObject.imgUrl}`, backgroundSize: "cover", backgroundPosition: "center" }}
                            ></div>
                        </div>
                        <div className="col">
                            <h5 className="mb-0">{fileObject.getDisplayName()}</h5>
                            <small className="text-muted">{fileObject.fullPath}</small>
                        </div>
                        {episodeObject && 
                            <div className="col-auto d-flex align-items-center pe-0" key={`${animeObject.id}-${episodeObject.id}-${tick}`}>
                                <Button variant={getMarkCompletedButtonStyle(episodeObject, fileObject.isPreferred) + " btn-sm"} onClick={() => {
                                    // copyTextToClipboard(fileObject.fullPath);
                                    animeListManager.updateAnimeEpStatus(animeObject.id, episodeObject.id);
                                    setTick(tick + 1);
                                    toast.success("Episode marked as completed");
                                }}>{episodeObject.isCompleted() ? "Completed" : "Mark Completed"} (EP {episodeObject ? episodeObject.sort : "N/A"})</Button>
                            </div>
                            
                        }
                        <div className="col-auto d-flex align-items-center pe-0">
                            <Button variant="outline-primary btn-sm" onClick={() => {
                                copyTextToClipboard(fileObject.getAllCommands().join(";"));
                                toast.success("Commands copied to clipboard");
                            }}><i className="bi bi-clipboard"></i></Button>
                        </div>
                        <div className="col-auto d-flex align-items-center">
                            <CustomToggle eventKey="1"><i className="bi bi-chevron-down"></i></CustomToggle>
                        </div>
                        
                    </div>
                    
                </Card.Header>
                <Accordion.Collapse eventKey="1">
                <Card.Body>
                <h5>File Details:</h5>
                <Table responsive="sm" hover>
                    
                    <tbody>
                    <tr>
                        <td className="fw-bold">File Name</td>
                        <td>{fileObject.name}</td>
                        <td><i className="bi bi-arrow-right"></i></td>
                        <td>{fileObject.preferredFileName}</td>
                        

                    </tr>
                    <tr>
                        <td className="fw-bold">File Path</td>
                        <td>{fileObject.fullPath}</td>
                        <td><i className="bi bi-arrow-right"></i></td>
                        <td>{fileObject.preferredFolderPath}/{fileObject.preferredFileName}</td>

                    </tr>
                    <tr>
                        <td className="fw-bold">File Size</td>
                        <td>{fileObject.getFileSize()}</td>
                        <td></td>
                        <td></td>
     
                    </tr>
                    <tr>
                        <td className="fw-bold">Extension</td>
                        <td>{fileObject.extension}</td>
                        <td></td>
                        <td></td>
     
                    </tr>
                    <tr>
                        <td className="fw-bold">Preferred</td>
                        <td><i className={fileObject.isPreferred ? "bi bi-check-circle-fill text-success" : "bi bi-x-circle-fill text-danger"}></i></td>
                        <td></td>
                        <td></td>
     
                    </tr>
                    <tr>
                        <td className="fw-bold">Episodes</td>
                        <td><AnimeContentProgressBarComponent animeId={animeObject.id} /></td>
                        <td></td>
                        <td></td>
     
                    </tr>
                    
                    </tbody>
                </Table>
                <h5>Tasks:</h5>
                <Table responsive="sm" hover>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th className='text-center'>Path</th>
                            <td className='text-center'>Matched</td>
                            <td>Type</td>
                            <td>Target Path</td>
                            <td></td>
                        </tr>   
                    </thead>
                    <tbody>
                         
                    {fileObject.tasks.map((task, index) => {
                        
                        return (
                            
                            <tr key={index}>
                                <td className="fw-bold">{index + 1}</td>
                                <td  className='text-center'><i className={task.pathExist ? "bi bi-check-circle-fill text-success" : "bi bi-x-circle-fill text-danger"}></i></td>
                                <td  className='text-center'><i className={task.initialized ? "bi bi-check-circle-fill text-success" : "bi bi-x-circle-fill text-danger"}></i></td>
                                <td>{task.type}</td>
                                <td><pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', marginBottom: 0 }}><code>{task.destinationPath}</code></pre></td>
                                <td><Button variant="primary btn-sm" onClick={() => {
                                    copyTextToClipboard(task.command);
                                    toast.success("Commands copied to clipboard");
                                }}><i className="bi bi-clipboard"></i></Button></td>
                            </tr>
                        )
                    })}
                    
                    
                    </tbody>
                </Table>
                </Card.Body>
                </Accordion.Collapse>
            </Card>
        </Accordion>

    )
}

export default AnimeDownloadFileComponent;
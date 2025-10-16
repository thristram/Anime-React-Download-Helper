'use client';

import React, { useState, useContext, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import animeListManager from '@/lib/AnimeListManager';
import { AppContext } from '@/AppContext';
import downloadCommendsManager from '@/lib/DownloadCommendsManager';

const InputTextComponent = ({animeObject}) => {
    const [tick, setTick] = useState(0);
    const {outputText, currentTab, updateOutputText, getPreviousTab } = useContext(AppContext);
    const [inputValue, setInputValue] = useState('http://dav.mypikpak.com//1%E6%96%B0%E7%95%AA%20Box%202025%20fall/incoming');
    const [selectedPathIndex, setSelectedPathIndex] = useState(0);
    const [selectedLib, setSelectedLib] = useState('rclone');

    const generateOutputText = useCallback((value) => {
        downloadCommendsManager.inputPath = value;
        downloadCommendsManager.outputPathConfig = selectedPathIndex;
        downloadCommendsManager.outputType = currentTab;
        downloadCommendsManager.downloadLib = selectedLib;

        const commands = downloadCommendsManager.generateCommands();
        // Update output text with generated commands
        if (updateOutputText) {
            updateOutputText(commands);
        }
        // copyTextToClipboard(value);
    }, [selectedPathIndex, currentTab, selectedLib, updateOutputText]);

    useEffect(() => {
        const previousTab = getPreviousTab();
        if(previousTab === 4){
            console.log("getPreviousTab() === 4");
            setInputValue("");
        }
    }, [currentTab, getPreviousTab]);

    const handleTextareaChange = (e) => {
        const value = e.target.value;
        setInputValue(value);
        
    };

    useEffect(() => {
        try {
            generateOutputText(inputValue);
        } catch (error) {
            toast.error('Error generating commands:', error.message);
            if (updateOutputText) {
                updateOutputText('Error generating commands: ' + error.message);
            }
        }
    }, [inputValue, generateOutputText]);

    const copyTextToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        console.log('Text copied to clipboard successfully!' + text);
    }

    const handlePathChange = (e) => {
        const selectedIndex = parseInt(e.target.value);
        setSelectedPathIndex(selectedIndex);
        downloadCommendsManager.outputPathConfig = selectedIndex;
        generateOutputText(inputValue);
    };

    const handleLibChange = (e) => {
        const selectedLib = e.target.value;
        setSelectedLib(selectedLib);
        downloadCommendsManager.downloadLib = selectedLib;
        generateOutputText(inputValue);

        getAnimeFromBgmapi("Witch Watch");
    };

    const getAnimeFromBgmapi = async (prompt) => {
        const response = await fetch(`https://api.bgm.tv/search/subject/${encodeURIComponent(prompt)}?type=2`);
        const data = await response.json();
        console.log(data);
        return data;
    }

    return (
        <div>
            <div className="mb-3 function-tab function-tab-1 function-tab-2">
              <label htmlFor="inputFilePath" className="form-label">Please Enter The Path</label>
              <textarea 
                className="form-control" 
                id="inputFilePath" 
                rows="3" 
                value={inputValue}
                onChange={handleTextareaChange}
                placeholder="Enter file path(s) separated by newlines"
              />
            </div>
            {currentTab === 1 && <div className='row'>
                <h5>Select Download Destination</h5>
                <div className='row'>
                     {
                         downloadCommendsManager.outputPaths.map((path, index) => (
                             <div className="input-group mb-3" key={index}>
                                 <div className="input-group-text">
                                     <input 
                                         className="form-check-input mt-0" 
                                         type="radio" 
                                         name="selectPath" 
                                         aria-label="Radio button for following text input" 
                                         checked={selectedPathIndex === index} 
                                         value={index}
                                         onChange={handlePathChange}
                                     />
                                 </div>
                                 <input type="text" className="form-control" aria-label='' value={path} readOnly/>
                             </div>
                         ))
                     }
                    
                </div>
                <h5>Select Download Config</h5>
                <div className='row'>
                    <div className="input-group mb-3">
                        <div className="input-group-text">
                        <input 
                            className="form-check-input mt-0" 
                            type="radio" 
                            name="selectLib" 
                            aria-label="Radio button for following text input" 
                            checked={selectedLib === 'rclone'} 
                            value="rclone"
                            onChange={handleLibChange}
                        />
                        </div>
                        <input type="text" className="form-control" aria-label='' value='rclone' readOnly/>
                    </div>
                    <div className="input-group mb-3">
                        <div className="input-group-text">
                        <input 
                            className="form-check-input mt-0" 
                            type="radio" 
                            name="selectLib" 
                            aria-label="Radio button for following text input" 
                            checked={selectedLib === 'rsync'} 
                            value="rsync"
                            onChange={handleLibChange}
                        />
                        </div>
                        <input type="text" className="form-control" aria-label='' value='rsync' readOnly/>
                    </div>
                </div>
                </div>
            }
            
            
        </div>
    );
};

export default InputTextComponent;

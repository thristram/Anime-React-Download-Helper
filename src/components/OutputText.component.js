import React, { useState, useContext } from 'react';
import { toast } from 'react-toastify';
import animeListManager from '@/lib/AnimeListManager';
import downloadCommendsManager from '@/lib/DownloadCommendsManager';
import { AppContext } from '@/AppContext';

const OutputTextComponent = ({animeObject}) => {
    const [tick, setTick] = useState(0);
    const { outputText, currentTab, updateOutputText } = useContext(AppContext);

    const handleCopyTextToClipboard = () => {
        navigator.clipboard.writeText(outputText);
        console.log('Text copied to clipboard successfully!' + outputText);
        toast.success('Copied to clipboard successfully!');
    }

    const handleGenerateLink = () => {
        console.log(`currentTab: ${currentTab}`);
        switch(currentTab){
            case 1:
            case 2:
                updateOutputText(downloadCommendsManager.generateCommands());
                toast.success('Successfully generate commands');
                break;
            case 3:
                updateOutputText(animeListManager.exportSaveData());
                toast.success('Successfully export anime list');
                break;    
        }
        handleCopyTextToClipboard()
    }
    

    return (
        <div>
            <div className="row mt-3">
                <div className="col-11">
                    <h5>Output</h5>
                </div>
                {currentTab === 3 && (
                <div className="col-1 text-end">
                    <span className="text-muted">{animeListManager.getExportSize()} MB</span>
                </div>
                )}
                <div className="mb-3 function-tab function-tab-1  function-tab-2  function-tab-3">
                    <textarea className="form-control" id="outputPath" rows="3" key={currentTab} value={outputText} readOnly></textarea>
                </div>
                <div className="mb-3">
                    <a className="btn btn-primary me-2" role="button" onClick={handleGenerateLink}>Generate Link</a>
                    <a className="btn btn-primary" href="#" role="button" onClick={handleCopyTextToClipboard}>Copy</a>
                </div>
            </div>

        </div>
    );
};

export default OutputTextComponent;

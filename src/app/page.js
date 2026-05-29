'use client';

import { useState, useEffect, useContext } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import { AppContext } from '@/AppContext';
import TrackAnimeProgressComponent from '@/components/TrackAnimeProgress.component';
import AnimeDownloadFolderComponent from '@/components/AnimeDownloadFolder.component';
import OutputTextComponent from '@/components/OutputText.component';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import InputTextComponent from '@/components/InputText.component';

export default function Home() {
  const [requestMethod, setRequestMethod] = useState(5);
  const { updateCurrentTab, updateOutputText, currentTab } = useContext(AppContext);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    async function initFromRemoteData() { 
      await animeListManager.initFromRemoteData();
      setRefreshTick(refreshTick + 1);
    }
    initFromRemoteData();
    
  }, [updateCurrentTab]);

  
  useEffect(() => {
    // Import Bootstrap JavaScript
    import('bootstrap/dist/js/bootstrap.bundle.min.js');
    // Only update tab if it's different from current to prevent loops
    if (requestMethod !== currentTab) {
      updateCurrentTab(requestMethod);
    }
    switch(requestMethod){
      case 3:
        updateOutputText(animeListManager.exportSaveData());
        break;
      case 2:
        break;
    }
  }, [requestMethod, updateCurrentTab, updateOutputText, currentTab]);

  const handleSwitchTab = (event) => {
    const newTabValue = parseInt(event.target.value);
    setRequestMethod(newTabValue);
    // updateCurrentTab will be called by useEffect when requestMethod changes
    // This prevents duplicate calls and potential loops
  };

  return (
    <main>
      <div className='container'>
        <div className='row'>
          <h1>Anime Download Helper</h1>
        </div>

        <div className='page-selector'>
          <form>
            <select 
              className="form-select form-select-lg mb-3" 
              aria-label="Large select example" 
              value={requestMethod}
              onChange={handleSwitchTab}
            >
            <option value={1}>Download Files</option>
            <option value={2}>Remove TC</option>
            <option value={3}>Track Progress</option>
            <option value={4}>Extract Magnet Links</option>
            <option value={5}>Review Download Folder</option>
            </select>
          </form>
        </div>
        {(requestMethod === 1 || requestMethod === 2 || requestMethod === 4) && <InputTextComponent />}
        {requestMethod === 3 && <TrackAnimeProgressComponent key={refreshTick}/>}
        {requestMethod === 5 && <AnimeDownloadFolderComponent/>}
        {(requestMethod === 1 || requestMethod === 2 || requestMethod === 4 || requestMethod === 5) && <OutputTextComponent />}
        
        <ToastContainer />
      </div>

      
    </main>
  );
}

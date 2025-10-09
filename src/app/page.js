'use client';

import { useState, useEffect, useContext } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import { AppContext } from '@/AppContext';
import TrackAnimeProgressComponent from '@/components/TrackAnimeProgress.component';
import OutputTextComponent from '@/components/OutputText.component';
import animeListManager from '@/lib/AnimeListManager';
import InputTextComponent from '@/components/InputText.component';

export default function Home() {
  const [requestMethod, setRequestMethod] = useState(3);
  const { updateCurrentTab, updateOutputText } = useContext(AppContext);

  
  useEffect(() => {
    // Import Bootstrap JavaScript
    import('bootstrap/dist/js/bootstrap.bundle.min.js');
    updateCurrentTab(requestMethod);
    switch(requestMethod){
      case 3:
        updateOutputText(animeListManager.exportSaveData());
        break;
      case 2:
        break;
    }
  }, [requestMethod, updateCurrentTab, updateOutputText]);

  const handleSwitchTab = (event) => {
    setRequestMethod(parseInt(event.target.value));
    const value = event.target.value;
    console.log(value)
    updateCurrentTab(parseInt(value));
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
            </select>
          </form>
        </div>
        {(requestMethod === 1 || requestMethod === 2 || requestMethod === 4) && <InputTextComponent />}
        {requestMethod === 3 && <TrackAnimeProgressComponent />}
        {(requestMethod === 1 || requestMethod === 2 || requestMethod === 3 || requestMethod === 4) && <OutputTextComponent />}
        <ToastContainer />
      </div>

      
    </main>
  );
}

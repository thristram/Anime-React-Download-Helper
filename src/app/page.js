'use client';

import { useState, useEffect, useContext } from 'react';
import { Container, Nav, Stack } from 'react-bootstrap';
import { ToastContainer } from 'react-toastify';
import { AppContext } from '@/AppContext';
import TrackAnimeProgressComponent from '@/components/TrackAnimeProgress.component';
import AnimeDownloadFolderComponent from '@/components/AnimeDownloadFolder.component';
import OutputTextComponent from '@/components/OutputText.component';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import InputTextComponent from '@/components/InputText.component';
import userSettingsManager from '@/lib/DataManagers/UserSettingsManager';



const NAV_ITEMS = [
  { value: 1, label: 'Download Files', icon: 'bi-download' },
  { value: 2, label: 'Remove TC', icon: 'bi-scissors' },
  { value: 3, label: 'Track Progress', icon: 'bi-collection-play' },
  { value: 4, label: 'Extract Magnet Links', icon: 'bi-magnet' },
  { value: 5, label: 'Review Download Folder', icon: 'bi-folder2-open' },
];

export default function Home() {
  
  const [requestMethod, setRequestMethod] = useState(0);
  const { updateCurrentTab, updateOutputText, currentTab } = useContext(AppContext);

  useEffect(() => {
    import('bootstrap/dist/js/bootstrap.bundle.min.js');
    
    if(userSettingsManager.localStorage === null){
      userSettingsManager.setLocalStorage(localStorage);
      if(requestMethod === 0){
        setRequestMethod(Number(userSettingsManager.getSettingsByKey('selectedTabs')));
      }
    }
    if (requestMethod !== currentTab) {
      console.log("selectedTabs: requestMethod !== currentTab: requestMethod: ", requestMethod, currentTab);
      updateCurrentTab(requestMethod);
    }
    switch (requestMethod) {
      case 3:
        updateOutputText(animeListManager.exportSaveData());
        break;
      case 2:
        break;
      default:
        break;
    }
  }, [requestMethod, updateCurrentTab, updateOutputText, currentTab]);

  const handleSwitchTab = (newTabValue) => {
    setRequestMethod(newTabValue);
  };

  return (
    <Container fluid as="main" className="app-layout d-flex flex-nowrap p-0">
      <Stack
        direction="vertical"
        className="app-sidebar flex-shrink-0 p-3"
      >
        <Stack direction="horizontal" className="align-items-center mb-3">
          <i className="bi bi-film fs-4 me-2" aria-hidden="true"></i>
          <span className="fs-5 fw-semibold">Anime Helper</span>
        </Stack>
        <hr className="my-2" />
        <Nav
          variant="pills"
          className="flex-column mb-auto"
          activeKey={String(requestMethod)}
          onSelect={(selectedKey) => {
            if (selectedKey !== null) {
              handleSwitchTab(Number(selectedKey));
            }
          }}
        >
          {NAV_ITEMS.map((item) => (
            <Nav.Item key={item.value}>
              <Nav.Link eventKey={String(item.value)} className="text-start">
                <i className={`bi ${item.icon} me-2`} aria-hidden="true"></i>
                {item.label}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>
      </Stack>

      <div className="b-example-vr" aria-hidden="true"></div>

      <Container fluid className="app-main py-4">
        {(requestMethod === 1 || requestMethod === 2 || requestMethod === 4) && <InputTextComponent />}
        {requestMethod === 3 && <TrackAnimeProgressComponent />}
        {requestMethod === 5 && <AnimeDownloadFolderComponent />}
        {(requestMethod === 1 || requestMethod === 2 || requestMethod === 4 || requestMethod === 5) && <OutputTextComponent />}

        <ToastContainer />
      </Container>
    </Container>
  );
}

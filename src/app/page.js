'use client';

import { useState, useEffect, useContext } from 'react';
import { Container, Nav, Stack, Collapse } from 'react-bootstrap';
import { ToastContainer } from 'react-toastify';
import { AppContext } from '@/AppContext';
import TrackAnimeProgressComponent from '@/components/TrackAnimeProgress.component';
import AnimeDownloadFolderComponent from '@/components/AnimeDownloadFolder.component';
import OutputTextComponent from '@/components/OutputText.component';
import animeListManager from '@/lib/DataManagers/AnimeListManager';
import InputTextComponent from '@/components/InputText.component';
import userSettingsManager from '@/lib/DataManagers/UserSettingsManager';
import SettingsComponent from '@/components/Settings.component';
import { UI_TAB, UI_TAB_LABEL, UI_TAB_ICON } from '@/enum';

const UTILITY_TAB_KEYS = ['DOWNLOAD_FILES', 'REMOVE_TC', 'EXTRACT_MAGNET_LINKS'];
const UTILITY_TABS = UTILITY_TAB_KEYS.map((key) => UI_TAB[key]);


const NAV_ITEMS = [
  { value: 1, label: 'Download Files', icon: 'bi-download' },
  { value: 2, label: 'Remove TC', icon: 'bi-scissors' },
  { value: 3, label: 'Track Progress', icon: 'bi-collection-play' },
  { value: 4, label: 'Extract Magnet Links', icon: 'bi-magnet' },
  { value: 5, label: 'Review Download Folder', icon: 'bi-folder2-open' },
];

export default function Home() {
  
  const [requestMethod, setRequestMethod] = useState(0);
  const [requestMethodLabel, setRequestMethodLabel] = useState('');
  const [utilitiesOpen, setUtilitiesOpen] = useState(() => UTILITY_TABS.includes(Number(userSettingsManager.getSettingsByKey('selectedTabs'))));
  const { updateCurrentTab, updateOutputText, currentTab, authState, signOut } = useContext(AppContext);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setAuthError(params.get('authError') || '');
  }, []);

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
    for(let key in UI_TAB){
      if(UI_TAB[key] === requestMethod){
        setRequestMethodLabel(UI_TAB_LABEL[key]);
        break;
      }
    }
  }, [requestMethod, updateCurrentTab, updateOutputText, currentTab]);

  useEffect(() => {
    if (UTILITY_TABS.includes(requestMethod)) {
      setUtilitiesOpen(true);
    }
  }, [requestMethod]);

  const handleSwitchTab = (newTabValue) => {
    setRequestMethod(newTabValue);
  };

  if (authState.loading) {
    return (
      <Container fluid as="main" className="d-flex align-items-center justify-content-center vh-100">
        <div className="text-muted">Checking session...</div>
      </Container>
    );
  }

  if (authState.oidcEnabled && !authState.authenticated) {
    return (
      <Container fluid as="main" className="d-flex align-items-center justify-content-center vh-100">
        <div className="card shadow-sm p-4" style={{ maxWidth: 420, width: '100%' }}>
          <div className="d-flex align-items-center mb-3">
            <i className="bi bi-film fs-3 me-2 text-primary" aria-hidden="true"></i>
            <h4 className="mb-0">Anime Helper</h4>
          </div>
          <p className="text-muted small mb-3">Sign in with your OIDC account to access your collection and AKS.</p>
          {authError && (
            <div className="alert alert-danger py-2 small" role="alert">
              Sign-in error: {authError}
            </div>
          )}
          <a href="/api/auth/sign-in" className="btn btn-primary w-100">
            Sign in
          </a>
        </div>
      </Container>
    );
  }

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
          activeKey={requestMethod > 0 ? String(requestMethod) : undefined}
          onSelect={(selectedKey) => {
            if (selectedKey !== null) {
              handleSwitchTab(Number(selectedKey));
            }
          }}
        >
          {(() => {
            let utilitiesRendered = false;

            return Object.keys(UI_TAB).map((item) => {
              if (UTILITY_TAB_KEYS.includes(item)) {
                if (utilitiesRendered) {
                  return null;
                }
                utilitiesRendered = true;

                return (
                  <Nav.Item key="utilities">
                    <button
                      type="button"
                      className="nav-link w-100 text-start d-flex justify-content-between align-items-center"
                      onClick={() => setUtilitiesOpen((open) => !open)}
                      aria-expanded={utilitiesOpen}
                    >
                      <span>
                        <i className="bi bi-tools me-2" aria-hidden="true"></i>
                        Utilities
                      </span>
                      <i className={`bi bi-chevron-${utilitiesOpen ? 'down' : 'right'}`} aria-hidden="true"></i>
                    </button>
                    <Collapse in={utilitiesOpen}>
                      <nav className="nav flex-column ps-3">
                        {UTILITY_TAB_KEYS.map((utilityKey) => (
                          <Nav.Item key={UI_TAB[utilityKey]}>
                            <Nav.Link
                              eventKey={String(UI_TAB[utilityKey])}
                              className="text-start py-2"
                            >
                              <i className={`bi ${UI_TAB_ICON[utilityKey]} me-2`} aria-hidden="true"></i>
                              {UI_TAB_LABEL[utilityKey]}
                            </Nav.Link>
                          </Nav.Item>
                        ))}
                      </nav>
                    </Collapse>
                  </Nav.Item>
                );
              }

              return (
                <Nav.Item key={UI_TAB[item]}>
                  <Nav.Link eventKey={String(UI_TAB[item])} className="text-start">
                    <i className={`bi ${UI_TAB_ICON[item]} me-2`} aria-hidden="true"></i>
                    {UI_TAB_LABEL[item]}
                  </Nav.Link>
                </Nav.Item>
              );
            });
          })()}
        </Nav>
        <hr className="my-2" />
        <div className="small">
          {authState.oidcEnabled && authState.user ? (
            <div className="d-flex align-items-center justify-content-between gap-2">
              <span className="text-truncate text-muted" title={authState.user.email || authState.user.subject}>
                {authState.user.name || authState.user.email || authState.user.subject}
              </span>
              <button type="button" className="btn btn-outline-secondary btn-sm py-0 px-2" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : (
            <span className="text-muted">Local Dev Mode</span>
          )}
        </div>
      </Stack>

      <div className="b-example-vr" aria-hidden="true"></div>

      <Container fluid className="app-main py-4">

        <h3 className="mb-4">{requestMethodLabel}</h3>
        {[UI_TAB.DOWNLOAD_FILES, UI_TAB.EXTRACT_MAGNET_LINKS, UI_TAB.REMOVE_TC].includes(requestMethod) && <InputTextComponent />}
        {[UI_TAB.TRACK_PROGRESS].includes(requestMethod) && <TrackAnimeProgressComponent />}
        {[UI_TAB.REVIEW_DOWNLOAD_FOLDER, UI_TAB.REVIEW_TORRENT_LINK].includes(requestMethod) && <AnimeDownloadFolderComponent type={requestMethod} />}
        {[UI_TAB.DOWNLOAD_FILES, UI_TAB.EXTRACT_MAGNET_LINKS, UI_TAB.REMOVE_TC, UI_TAB.REVIEW_DOWNLOAD_FOLDER, UI_TAB.REVIEW_TORRENT_LINK].includes(requestMethod) && <OutputTextComponent />}
        {[UI_TAB.SETTINGS].includes(requestMethod) && <SettingsComponent />}
        <ToastContainer />

      </Container>
    </Container>
  );
}

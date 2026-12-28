'use client'

import { createContext, useState, useEffect, useContext } from "react";
import {
    getAnimeDataLoadState,
    startAnimeDataPreload,
    subscribeAnimeDataLoad,
} from '@/lib/appBootstrap';
import httpClient from '@/lib/HTTPClient';
import userSettingsManager from '@/lib/DataManagers/UserSettingsManager';


export const AppContext = createContext(null);

export function AppProvider({ children }) {
    const [animeIdForEdit, setAnimeIdForEdit] = useState("");
    const [outputText, setOutputText] = useState("");
    const [currentTab, setCurrentTab] = useState(0);
    const [refreshTick, setRefreshTick] = useState(0);
    const [tabHistory, setTabHistory] = useState([0]);
    const [animeDataLoad, setAnimeDataLoad] = useState(() => getAnimeDataLoadState());
    const [authState, setAuthState] = useState({
        loading: true,
        oidcEnabled: false,
        authenticated: false,
        user: null,
    });

    useEffect(() => {
        const unsubscribe = subscribeAnimeDataLoad(setAnimeDataLoad);
        let cancelled = false;

        (async () => {
            try {
                const status = await httpClient.getAuthStatus();
                if (cancelled) return;
                const nextAuth = {
                    loading: false,
                    oidcEnabled: Boolean(status?.oidcEnabled),
                    authenticated: Boolean(status?.authenticated),
                    user: status?.user || null,
                };
                setAuthState(nextAuth);
                if (!nextAuth.oidcEnabled || nextAuth.authenticated) {
                    startAnimeDataPreload();
                }
            } catch {
                if (cancelled) return;
                setAuthState({
                    loading: false,
                    oidcEnabled: false,
                    authenticated: true,
                    user: null,
                });
                startAnimeDataPreload();
            }
        })();

        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, []);

    const signOut = async () => {
        await httpClient.signOut();
        setAuthState((prev) => ({
            ...prev,
            authenticated: false,
            user: null,
        }));
        window.location.href = '/';
    };

    const updateIdForEdit = newValue => {
        setAnimeIdForEdit(newValue);
    };

    const refreshAnimeList = () => {
        setRefreshTick(prev => prev + 1);
    };

    const updateOutputText = newValue => {
        setOutputText(newValue);
    };

    const updateCurrentTab = newValue => {
        if (newValue === currentTab) {
            console.log(`Prevented loop: trying to set tab ${newValue} which is already current`);
            return;
        }

        setCurrentTab(newValue);
        userSettingsManager.setLocalSettingsByKey('selectedTabs', newValue);

        setTabHistory(prevHistory => {
            const newHistory = [...prevHistory];
            if (newHistory[newHistory.length - 1] !== newValue) {
                newHistory.push(newValue);
                if (newHistory.length > 10) {
                    newHistory.shift();
                }
            }
            console.log(`tabHistory updated: ${JSON.stringify(newHistory)}`);
            return newHistory;
        });
    };

    const getPreviousTab = () => {
        if (tabHistory.length < 2) {
            return null;
        }
        return tabHistory[tabHistory.length - 2];
    };

    const animeDataProvider = {
        tabHistory,
        getPreviousTab,
        animeIdForEdit,
        updateIdForEdit,
        refreshTick,
        refreshAnimeList,
        outputText,
        updateOutputText,
        currentTab,
        updateCurrentTab,
        authState,
        signOut,
        isAnimeDataReady: animeDataLoad.isReady,
        isAnimeDataLoading: animeDataLoad.isLoading,
        animeDataLoadError: animeDataLoad.error,
        animeDataLoadStatus: animeDataLoad.status,
    }

    return (
      <AppContext.Provider value={animeDataProvider}>
        {children}
      </AppContext.Provider>
    );
}

/** React hook for components that need to wait for app-level anime data preload. */
export function useAnimeDataReady() {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useAnimeDataReady must be used within AppProvider');
    }
    return {
        isReady: context.isAnimeDataReady,
        isLoading: context.isAnimeDataLoading,
        error: context.animeDataLoadError,
        status: context.animeDataLoadStatus,
    };
}

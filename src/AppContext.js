'use client'

import { createContext, useState, useEffect } from "react";
export const AppContext = createContext(null);

export function AppProvider({ children }) {
    const [animeIdForEdit, setAnimeIdForEdit] = useState("");
    const [outputText, setOutputText] = useState("");
    const [currentTab, setCurrentTab] = useState(0);
    const [refreshTick, setRefreshTick] = useState(0);
  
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
        setCurrentTab(newValue);
    };

    const animeDataProvider = {
        animeIdForEdit,
        updateIdForEdit,
        refreshTick,
        refreshAnimeList,
        outputText,
        updateOutputText,
        currentTab,
        updateCurrentTab
    }
  
    return (
      <AppContext.Provider value={animeDataProvider}>
        {children}
      </AppContext.Provider>
    );
  }
  
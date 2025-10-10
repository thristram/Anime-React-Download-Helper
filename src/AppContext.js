'use client'

import { createContext, useState, useEffect } from "react";
export const AppContext = createContext(null);

export function AppProvider({ children }) {
    const [animeIdForEdit, setAnimeIdForEdit] = useState("");
    const [outputText, setOutputText] = useState("");
    const [currentTab, setCurrentTab] = useState(0);
    const [refreshTick, setRefreshTick] = useState(0);
    const [tabHistory, setTabHistory] = useState([0]); // Initialize with current tab

  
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
        // Prevent setting the same tab as current (prevents loops)
        if (newValue === currentTab) {
            console.log(`Prevented loop: trying to set tab ${newValue} which is already current`);
            return;
        }
        
        setCurrentTab(newValue);
        
        // Update tab history, preventing consecutive duplicates
        setTabHistory(prevHistory => {
            const newHistory = [...prevHistory];
            // Only add to history if it's different from the last tab
            if (newHistory[newHistory.length - 1] !== newValue) {
                newHistory.push(newValue);
                // Limit history size to prevent memory issues
                if (newHistory.length > 10) {
                    newHistory.shift();
                }
            }
            console.log(`tabHistory updated: ${JSON.stringify(newHistory)}`);
            return newHistory;
        });
    };
    
    const getPreviousTab = () => {
        // Return the second-to-last tab, or null if history is too short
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
        updateCurrentTab
    }
  
    return (
      <AppContext.Provider value={animeDataProvider}>
        {children}
      </AppContext.Provider>
    );
  }
  
import React, { createContext, useContext, useState, useEffect } from "react";
import { useLiveData } from "./useLiveData";

// This makes a really good version of settings 
// so that you can just call the hook, get the settings object, and get settings immediately. 
// This is so you dont have to interface with the ever changing localStorage
// When you add things you will thank me later!

const defaultSettings = {
    // darkmode: false,
    // royalLunch: "A",  // Old setting key
    // grayLunch: "A",   // Old setting key
    // blueDayLunch: "a", // commented out for 4 to 3 lunch switch
    // grayDayLunch: "a", // commented out for 4 to 3 lunch switch
    blueDayLunch: "b", // New setting key (lowercase to match the settings UI)
    grayDayLunch: "b", // New setting key (lowercase to match the settings UI)
    snow: true, //for winter
    themeMode: "dark",
    themeStyle: "normal", //
    seniorPrank: false, // for end of school
    showTimerInTitle: false, // for showing timer in title
    weatherEffects: false,
    countdownWarningMinutes: 0, // opt-in: red border on countdown circle when remaining time <= this many minutes. 0 = off
};

// commented out for 4 to 3 lunch switch: "a" is no longer a valid lunch letter,
// so any user with a previously stored "a" is migrated to "b" below.
const migrateLunchLetter = (lunch) => (lunch === "a" ? "b" : lunch);

const sanitizeSettings = (storedSettings = {}) => {
    const { confetti: _confetti, ...rest } = storedSettings;
    const merged = {
        ...defaultSettings,
        ...rest,
    };
    return {
        ...merged,
        blueDayLunch: migrateLunchLetter(merged.blueDayLunch),
        grayDayLunch: migrateLunchLetter(merged.grayDayLunch),
    };
};

const SettingsContext = createContext();

export const SettingsProvider = ({ children }) => {
    const [settings, setSettings] = useState(() => {
        const storedSettings = localStorage.getItem("settings");
        return storedSettings ? sanitizeSettings(JSON.parse(storedSettings)) : defaultSettings;
    });
    const [breakClockConfetti, setBreakClockConfetti] = useState(false);

    const { breakClock } = useLiveData();
    const breakEnd = breakClock?.End_Date;

    // Turn the confetti on when the break clock runs out. Only uses the local clock, no requests.
    useEffect(() => {
        const endTime = new Date(breakEnd).getTime();
        if (!breakEnd || Number.isNaN(endTime)) {
            setBreakClockConfetti(false);
            return;
        }

        let timerId;
        const update = () => {
            const remaining = endTime - Date.now();
            setBreakClockConfetti(remaining <= 0);
            // Browsers can't time more than about 24 days, so wait at most a day at once
            if (remaining > 0) timerId = setTimeout(update, Math.min(remaining, 24 * 60 * 60 * 1000));
        };
        update();

        return () => clearTimeout(timerId);
    }, [breakEnd]);

    useEffect(() => {
        localStorage.setItem("settings", JSON.stringify(settings));
    }, [settings]);

    const updateSettings = (newSettings) => {
        setSettings((prevSettings) => {
            const { confetti: _confetti, ...safeSettings } = newSettings;
            return sanitizeSettings({ ...prevSettings, ...safeSettings });
        });
    };

    return (  
        <SettingsContext.Provider value={{ settings, updateSettings, breakClockConfetti, setBreakClockConfetti }}>
            {children}
        </SettingsContext.Provider>
    );
};


export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error("useSettings must be used within a SettingsProvider");
    }
    return context;
};

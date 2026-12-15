import React, { createContext, useContext, useState } from 'react';
import { useSoundEffects } from '../hooks/useSoundEffects';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [darkMode, setDarkMode] = useState(false);
  const { playHoverSound, playBubbleSound, playThemeSwitchSound, playTypingSound } = useSoundEffects();

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const nextDark = !prev;
      playThemeSwitchSound(nextDark);
      return nextDark;
    });
  };

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode, playHoverSound, playBubbleSound, playTypingSound }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return context;
};
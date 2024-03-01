import React, {createContext, useContext, useState} from 'react';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../services/LocalStorage';

const FontSizeContext = createContext();

export const useFontSize = () => useContext(FontSizeContext);

export const FontSizeProvider = ({children}) => {
  const [fontSize, setFontSize] = useState(0); // Initial font size
  const [iconSize, setIconSize] = useState(0); // Initial font size

  const getPreviousSizes = async () => {
    const fontSizeAsync = await getUserFromStorageAsync('FontSize');
    const iconSizeAsync = await getUserFromStorageAsync('IconSize');
    if (fontSizeAsync !== undefined) {
      setFontSize(fontSizeAsync);
    }
    if (iconSizeAsync !== undefined) {
      setIconSize(iconSizeAsync);
    }
  };

  React.useEffect(() => {
    getPreviousSizes();
  }, []);

  const updateFontSize = async newSize => {
    await saveUserInLocalStorageAsync(newSize, 'FontSize');
    setFontSize(newSize);
  };

  const updateIconSize = async newSize => {
    await saveUserInLocalStorageAsync(newSize, 'IconSize');
    setIconSize(newSize);
  };

  return (
    <FontSizeContext.Provider
      value={{fontSize, updateFontSize, iconSize, updateIconSize}}>
      {children}
    </FontSizeContext.Provider>
  );
};

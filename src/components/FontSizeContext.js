import React, {createContext, useContext, useState} from 'react';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../services/LocalStorage';
import {fontContext_values} from '../utils/constants';

const FontSizeContext = createContext();

export const useFontSize = () => useContext(FontSizeContext);

export const FontSizeProvider = ({children}) => {
  const [fontSize, setFontSize] = useState(0);
  const [iconSize, setIconSize] = useState(0);

  const getPreviousSizes = async () => {
    const fontSizeAsync = await getUserFromStorageAsync(
      fontContext_values.FontSize,
    );
    const iconSizeAsync = await getUserFromStorageAsync(
      fontContext_values.IconSize,
    );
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
    await saveUserInLocalStorageAsync(newSize, fontContext_values.FontSize);
    setFontSize(newSize);
  };

  const updateIconSize = async newSize => {
    await saveUserInLocalStorageAsync(newSize, fontContext_values.IconSize);
    setIconSize(newSize);
  };

  return (
    <FontSizeContext.Provider
      value={{fontSize, updateFontSize, iconSize, updateIconSize}}>
      {children}
    </FontSizeContext.Provider>
  );
};

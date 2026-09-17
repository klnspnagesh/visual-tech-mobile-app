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

  const fontChnageSaveFun = async () => {
    await saveUserInLocalStorageAsync(fontSize, fontContext_values.FontSize);
    await saveUserInLocalStorageAsync(iconSize, fontContext_values.IconSize);
  };
  const updateFontSize = async newSize => {
    setFontSize(newSize);
  };

  const updateIconSize = async newSize => {
    setIconSize(newSize);
  };

  const value = React.useMemo(
  () => ({
    fontSize,
    updateFontSize,
    iconSize,
    updateIconSize,
    fontChnageSaveFun,
  }),
  [fontSize, iconSize]
);

  return (
    <FontSizeContext.Provider
      value={value}>
      {children}
    </FontSizeContext.Provider>
  );
};

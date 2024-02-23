// FontSizeContext.js
import React, {createContext, useContext, useState} from 'react';

const FontSizeContext = createContext();

export const useFontSize = () => useContext(FontSizeContext);

export const FontSizeProvider = ({children}) => {
  const [fontSize, setFontSize] = useState(0); // Initial font size
  const [iconSize, setIconSize] = useState(0); // Initial font size
  const updateFontSize = newSize => {
    setFontSize(newSize);
  };

  const updateIconSize = newSize => {
    setIconSize(newSize);
  };

  return (
    <FontSizeContext.Provider
      value={{fontSize, updateFontSize, iconSize, updateIconSize}}>
      {children}
    </FontSizeContext.Provider>
  );
};

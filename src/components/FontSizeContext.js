// FontSizeContext.js
import React, {createContext, useContext, useState} from 'react';
import {FontsValues, updateFontsValues} from '../utils/Values';

const FontSizeContext = createContext();

export const useFontSize = () => useContext(FontSizeContext);

export const FontSizeProvider = ({children}) => {
  const [fontSize, setFontSize] = useState(FontsValues); // Initial font size
  const [iconSize, setIconSize] = useState(0); // Initial font size
  const updateFontSize = () => {
    const updatedValues = {};
    for (const key in FontsValues) {
      updatedValues[key] = FontsValues[key] + 2;
    }
    updateFontsValues(updatedValues);
    setFontSize(prevValues => {
      return {...prevValues, ...updatedValues};
    });
  };

  const updateIconSize = newSize => {
    setIconSize(newSize);
  };

  return (
    <FontSizeContext.Provider value={{fontSize, updateFontSize}}>
      {children}
    </FontSizeContext.Provider>
  );
};

import React from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import {getUserFromStorageAsync} from './src/services/LocalStorage';
import {updateFontsValues} from './src/utils/Values';

export default function App() {
  LogBox.ignoreAllLogs();
  const getUpdatedFonts = async () => {
    const Fonts = await getUserFromStorageAsync('FontValues');
    if (Object.keys(Fonts).length > 0) {
      updateFontsValues(Fonts);
    }
  };
  React.useEffect(() => {
    getUpdatedFonts();
  }, []);
  return (
    <FontSizeProvider>
      <Navigation />
    </FontSizeProvider>
  );
}

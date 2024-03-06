import React from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';

export default function App() {
  LogBox.ignoreAllLogs();

  return (
    <FontSizeProvider>
      <Navigation />
    </FontSizeProvider>
  );
}

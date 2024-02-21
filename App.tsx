import React from 'react';
import Navigation from './src/navigation/Navigation';
import { LogBox } from 'react-native';

export default function App() {
  LogBox.ignoreAllLogs();
  return <Navigation />;
}

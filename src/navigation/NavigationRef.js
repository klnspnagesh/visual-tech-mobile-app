import * as React from 'react';
export const navigationRef = React.createRef();
import AsyncStorage from '@react-native-async-storage/async-storage';

const NAV_HISTORY_KEY = 'NAVIGATION_HISTORY';

export const addToHistory = async (screenName, params = {}) => {
  console.log(screenName, params, 'screenName>>>>>>>>>screenName');
  try {
    const history = await getHistory();
    history.push({screenName, params});
    await AsyncStorage.setItem(NAV_HISTORY_KEY, JSON.stringify(history));
  } catch (e) {
    console.log('Failed to add to history', e);
  }
};

export function navigate(name, params) {
  navigationRef.current?.navigate(name, params);
}

export const getHistory = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(NAV_HISTORY_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.log('Failed to get history', e);
    return [];
  }
};

export const clearHistory = async () => {
  try {
    await AsyncStorage.removeItem(NAV_HISTORY_KEY);
  } catch (e) {
    console.log('Failed to clear history', e);
  }
};

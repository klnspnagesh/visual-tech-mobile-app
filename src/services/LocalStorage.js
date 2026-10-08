import AsyncStorage from '@react-native-async-storage/async-storage';

export const saveUserInLocalStorageAsync = (user, key) =>
  AsyncStorage.setItem(key, JSON.stringify(user));

export const saveLoginTimeStampAsync = async (time, key) => {
  AsyncStorage.setItem(key, JSON.stringify(time));
};

export const removeUserFromStorageAsync = async (key) => {
  try {
    await AsyncStorage.removeItem(key);
    return true; 
  } catch (e) {
    return false;
  }
};

export const getUserFromStorageAsync = async key => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value === null) {
      return;
    }
    const user = JSON.parse(value);

    return user;
  } catch (e) {
    console.error('[LocalStorage] getUserFromStorageAsync failed:', e);
  }
};

export const getLoginTimeStampStorageAsync = async key => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value === null) {
      return;
    }
    const timeStamp = JSON.parse(value);

    return timeStamp;
  } catch (e) {
    console.error('[LocalStorage] getLoginTimeStampStorageAsync failed:', e);
  }
};



export const getSponsorCountry = async () => {
  const country = await AsyncStorage.getItem('sponsorCountry');
  const callingCode = await AsyncStorage.getItem('sponsorCallingCode');
  return {country, callingCode};
};

export const setSponsorCountry = async (country, callingCode) => {
  await AsyncStorage.setItem('sponsorCountry', country);
  await AsyncStorage.setItem('sponsorCallingCode', callingCode);
};

export const getCurrentTimeWithOffset = () => {
  const now = new Date();

  const pad = n => (n < 10 ? `0${n}` : n);

  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1);
  const day = pad(now.getDate());

  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  const offset = -now.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const offsetHours = pad(Math.floor(Math.abs(offset) / 60));
  const offsetMinutes = pad(Math.abs(offset) % 60);

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}${sign}${offsetHours}:${offsetMinutes}`;
};
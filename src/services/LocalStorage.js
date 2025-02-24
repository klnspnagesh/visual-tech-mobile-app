import AsyncStorage from '@react-native-async-storage/async-storage';

export const saveUserInLocalStorageAsync = (user, key) =>
  AsyncStorage.setItem(key, JSON.stringify(user));

export const saveLoginTimeStampAsync = async (time, key) => {
  AsyncStorage.setItem(key, JSON.stringify(time));
};

export const removeUserFromStorageAsync = async key => {
  const value = await AsyncStorage.removeItem(key);
  try {
    const user = JSON.parse(value);
    return user;
  } catch (e) {}
};

export const getUserFromStorageAsync = async key => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value === null) {
      return;
    }
    const user = JSON.parse(value);

    return user;
  } catch (e) {}
};

export const getLoginTimeStampStorageAsync = async key => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value === null) {
      return;
    }
    const timeStamp = JSON.parse(value);

    return timeStamp;
  } catch (e) {}
};

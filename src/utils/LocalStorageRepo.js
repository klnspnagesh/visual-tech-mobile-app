import AsyncStorage from '@react-native-async-storage/async-storage';

export const removeUserFromStorageAsyn = async key => {
  const value = await AsyncStorage.removeItem(key);
  try {
    const user = JSON.parse(value);
    return user;
  } catch (e) {}
};

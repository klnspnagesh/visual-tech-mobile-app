import NetInfo from '@react-native-community/netinfo';

const InternetConnectionCheck = async () => {
  try {
    const result = await NetInfo.fetch();
    return result.isConnected;
  } catch (error) {
    return false;
  }
};

export default InternetConnectionCheck;

import NetInfo from '@react-native-community/netinfo';

const InternetConnectionCheck = async () => {
  try {
    const result = await NetInfo.fetch();
    console.log(result);
    return result.isConnected;
  } catch (error) {
    console.error('Error checking internet connection:', error);
    return false;
  }
};

export default InternetConnectionCheck;

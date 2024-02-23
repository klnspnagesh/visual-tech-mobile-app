import NetInfo from '@react-native-community/netinfo';

const InternetConnectionCheck = async () => {
  try {
    const state = await NetInfo.fetch();
    console.log(state, 'netconnection');
    return state.isConnected; // Return true if connected, false otherwise
  } catch (error) {
    console.error('Error checking internet connection:', error);
    return false; // Return false if an error occurs
  }
};

export default InternetConnectionCheck;

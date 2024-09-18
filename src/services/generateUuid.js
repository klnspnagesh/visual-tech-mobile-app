import DeviceInfo from 'react-native-device-info';
import { Platform } from 'react-native';

const generateUuid = async () => {
  console.log('called times')
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  let res = await DeviceInfo.getUniqueId();
  // UUID format: device id, dd-mm-yy, hr-min-sec
  if (Platform.OS === 'ios') {
    res = res.replace(/-/g, '');
  }

  return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
};

export default generateUuid;

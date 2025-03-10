import {useState, useEffect, useRef} from 'react';
import DeviceInfo from 'react-native-device-info';
import {Platform} from 'react-native';
import { uuidv4 } from 'react-native-compressor';
import { uuidv4 } from 'react-native-compressor';

export const Uuid = () => {
  const [uuid, setUUid] = useState('');
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    let res = await DeviceInfo.getUniqueId();
    //uuid formate res = device id , dd-mm-yy , hr-min-sec
    if (Platform.OS === 'ios') {
      res = res.replace(/-/g, '');
    }

    setUUid(`${res}${day}${month}${year}${hours}${minutes}${seconds}`);
  };
  return uuid;
};


export const useUuid = () => {
  const uuidRef = useRef(null);

  useEffect(() => {
    const fetchUuid = async () => {
      if (uuidRef.current === null) {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const day = now.getDate();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();

        let res = await DeviceInfo.getUniqueId();
        if (Platform.OS === 'ios') {
          res = res.replace(/-/g, '');
        }

        uuidRef.current = `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
      }
    };

    fetchUuid();
  }, []); // Empty dependency array ensures this effect runs only once

  return uuidRef.current;
};


export const generateUuidGlobal = async () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  // const milliseconds = now.getMilliseconds();
  let res = await DeviceInfo.getUniqueId();
  // UUID format: device id, dd-mm-yy, hr-min-sec
  if (Platform.OS === 'ios') {
    res = res.replace(/-/g, '');
  }
  return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;

  // const baseUuid = uuidv4();
  // return `${res}${day}${month}${year}${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`;
};


export const generateUuiduuidv4 = async () => {
  // Retrieve the current date and time components
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // Note: Month is zero-indexed in JavaScript.
  const day = now.getDate();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const milliseconds = now.getMilliseconds();

  // Get the device unique ID
  let deviceId = await DeviceInfo.getUniqueId();
  if (Platform.OS === 'ios') {
    // Remove dashes from the iOS device ID if present
    deviceId = deviceId.replace(/-/g, '');
  }

  // Generate a base UUID using uuidv4 (ensuring a new UUID on every call)
  const baseUuid = uuidv4();
  console.log(
    `${deviceId}-${day}${month}${year}-${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`,
    'UUID',
  );
  // Combine the device id, timestamp, and generated UUID to create a unique identifier.
  return `${deviceId}-${day}${month}${year}-${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`;
};
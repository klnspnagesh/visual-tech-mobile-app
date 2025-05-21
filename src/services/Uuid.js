import {useState, useEffect, useRef} from 'react';
import DeviceInfo from 'react-native-device-info';
import {Platform} from 'react-native';
import {uuidv4} from 'react-native-compressor';

// export const Uuid = () => {
//   const [uuid, setUUid] = useState('');
//   useEffect(() => {
//     fetchData();
//   }, []);

//   const fetchData = async () => {
//     const now = new Date();
//     const year = now.getFullYear();
//     const month = now.getMonth() + 1;
//     const day = now.getDate();
//     const hours = now.getHours();
//     const minutes = now.getMinutes();
//     const seconds = now.getSeconds();
//     let res = await DeviceInfo.getUniqueId();
//     if (Platform.OS === 'ios') {
//       res = res.replace(/-/g, '');
//     }

//     setUUid(`${res}${day}${month}${year}${hours}${minutes}${seconds}`);
//   };
//   return uuid;
// };

// export const Uuid = () => {
//   const [uuid, setUUid] = useState('');
//   useEffect(() => {
//     fetchData();
//   }, []);

//   const fetchData = async () => {
//     const now = new Date();
//     const year = now.getFullYear();
//     const month = now.getMonth() + 1;
//     const day = now.getDate();
//     const hours = now.getHours();
//     const minutes = now.getMinutes();
//     const seconds = now.getSeconds();
//     let res = await DeviceInfo.getUniqueId();
//     if (Platform.OS === 'ios') {
//       res = res.replace(/-/g, '');
//     }

//     setUUid(`${res}${day}${month}${year}${hours}${minutes}${seconds}`);
//   };
//   return uuid;
// };

export const Uuid = () => {
  const [uuid, setUuid] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      let id = await DeviceInfo.getUniqueId();

      if (Platform.OS === 'ios') {
        id = id.replace(/-/g, '');
      }

      const now = new Date();
      const parts = [
        now.getDate().toString().padStart(2, '0'),
        (now.getMonth() + 1).toString().padStart(2, '0'),
        now.getFullYear().toString().slice(-2),
        now.getHours().toString().padStart(2, '0'),
        now.getMinutes().toString().padStart(2, '0'),
        now.getSeconds().toString().padStart(2, '0'),
        now.getMilliseconds().toString().padStart(3, '0'),
      ];

      const timestamp = parts.join('');
      let combined = (id + timestamp).replace(/-/g, '');

      // Ensure exactly 32 characters
      if (combined.length > 32) {
        combined = combined.slice(0, 32);
      } else if (combined.length < 32) {
        const randomDigit = Math.floor(Math.random() * 10);
        combined = combined.padEnd(32, `${randomDigit}`);
      }
      setUuid(combined);
    };

    fetchData();
  }, []);

  return uuid;
};

// export const useUuid = () => {
//   const uuidRef = useRef(null);

//   useEffect(() => {
//     const fetchUuid = async () => {
//       if (uuidRef.current === null) {
//         const now = new Date();
//         const year = now.getFullYear();
//         const month = now.getMonth() + 1;
//         const day = now.getDate();
//         const hours = now.getHours();
//         const minutes = now.getMinutes();
//         const seconds = now.getSeconds();

//         let res = await DeviceInfo.getUniqueId();
//         if (Platform.OS === 'ios') {
//           res = res.replace(/-/g, '');
//         }

//         uuidRef.current = `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
//       }
//     };

//     fetchUuid();
//   }, []); // Empty dependency array ensures this effect runs only once

//   return uuidRef.current;
// };

// export const useUuid = () => {
//   const uuidRef = useRef(null);

//   useEffect(() => {
//     const fetchUuid = async () => {
//       if (uuidRef.current === null) {
//         const now = new Date();
//         const year = now.getFullYear();
//         const month = now.getMonth() + 1;
//         const day = now.getDate();
//         const hours = now.getHours();
//         const minutes = now.getMinutes();
//         const seconds = now.getSeconds();

//         let res = await DeviceInfo.getUniqueId();
//         if (Platform.OS === 'ios') {
//           res = res.replace(/-/g, '');
//         }

//         uuidRef.current = `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
//       }
//     };

//     fetchUuid();
//   }, []); // Empty dependency array ensures this effect runs only once

//   return uuidRef.current;
// };

export const useUuid = () => {
  const uuidRef = useRef(null);

  useEffect(() => {
    const fetchUuid = async () => {
      if (uuidRef.current === null) {
        let id = await DeviceInfo.getUniqueId();

        if (Platform.OS === 'ios') {
          id = id.replace(/-/g, '');
        }

        const now = new Date();
        const parts = [
          now.getDate().toString().padStart(2, '0'),
          (now.getMonth() + 1).toString().padStart(2, '0'),
          now.getFullYear().toString().slice(-2),
          now.getHours().toString().padStart(2, '0'),
          now.getMinutes().toString().padStart(2, '0'),
          now.getSeconds().toString().padStart(2, '0'),
          now.getMilliseconds().toString().padStart(3, '0'),
        ];

        const timestamp = parts.join('');
        let combined = (id + timestamp).replace(/-/g, '');

        // Ensure exactly 32 characters
        if (combined.length > 32) {
          combined = combined.slice(0, 32);
        } else if (combined.length < 32) {
          const randomDigit = Math.floor(Math.random() * 10);
          combined = combined.padEnd(32, `${randomDigit}`);
        }

        uuidRef.current = combined;
      }
    };

    fetchUuid();
  }, []); // Only runs once

  return uuidRef.current;
};

export const generateUuidGlobal = async () => {
  // const now = new Date();
  // const year = now.getFullYear();
  // const month = now.getMonth() + 1;
  // const day = now.getDate();
  // const hours = now.getHours();
  // const minutes = now.getMinutes();
  // const seconds = now.getSeconds();
  // let res = await DeviceInfo.getUniqueId();
  // if (Platform.OS === 'ios') {
  //   res = res.replace(/-/g, '');
  // }
  // return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;

  let id = await DeviceInfo.getUniqueId();
  if (Platform.OS === 'ios') {
    id = id.replace(/-/g, '');
  }

  const now = new Date();
  const parts = [
    now.getDate().toString().padStart(2, '0'),
    (now.getMonth() + 1).toString().padStart(2, '0'),
    now.getFullYear().toString().slice(-2),
    now.getHours().toString().padStart(2, '0'),
    now.getMinutes().toString().padStart(2, '0'),
    now.getSeconds().toString().padStart(2, '0'),
    now.getMilliseconds().toString().padStart(3, '0'),
  ];

  const timestamp = parts.join('');
  let combined = (id + timestamp).replace(/-/g, '');

  // Ensure exactly 32 characters
  if (combined.length > 32) {
    combined = combined.slice(0, 32);
  } else if (combined.length < 32) {
    const randomDigit = Math.floor(Math.random() * 10);
    combined = combined.padEnd(32, `${randomDigit}`);
  }

  return combined;
};

export const generateUuiduuidv4 = async () => {
  // Retrieve the current date and time components
  // const now = new Date();
  // const year = now.getFullYear();
  // const month = now.getMonth() + 1; // Note: Month is zero-indexed in JavaScript.
  // const day = now.getDate();
  // const hours = now.getHours();
  // const minutes = now.getMinutes();
  // const seconds = now.getSeconds();
  // const milliseconds = now.getMilliseconds();

  // // Get the device unique ID
  // let deviceId = await DeviceInfo.getUniqueId();
  // if (Platform.OS === 'ios') {
  //   // Remove dashes from the iOS device ID if present
  //   deviceId = deviceId.replace(/-/g, '');
  // }

  // // Generate a base UUID using uuidv4 (ensuring a new UUID on every call)
  // const baseUuid = uuidv4();
  // console.log(
  //   `${deviceId}-${day}${month}${year}-${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`,
  //   'UUID',
  // );
  // // Combine the device id, timestamp, and generated UUID to create a unique identifier.
  // return `${deviceId}-${day}${month}${year}-${hours}${minutes}${seconds}${milliseconds}-${baseUuid}`;

  let id = await DeviceInfo.getUniqueId();
  if (Platform.OS === 'ios') {
    id = id.replace(/-/g, '');
  }

  const now = new Date();
  const parts = [
    now.getDate().toString().padStart(2, '0'),
    (now.getMonth() + 1).toString().padStart(2, '0'),
    now.getFullYear().toString().slice(-2),
    now.getHours().toString().padStart(2, '0'),
    now.getMinutes().toString().padStart(2, '0'),
    now.getSeconds().toString().padStart(2, '0'),
    now.getMilliseconds().toString().padStart(3, '0'),
  ];

  const timestamp = parts.join('');
  let combined = (id + timestamp).replace(/-/g, '');

  // Ensure exactly 32 characters
  if (combined.length > 32) {
    combined = combined.slice(0, 32);
  } else if (combined.length < 32) {
    const randomDigit = Math.floor(Math.random() * 10);
    combined = combined.padEnd(32, `${randomDigit}`);
  }
  return combined;
};

export const generateUuidV32 = async () => {
  let id = await DeviceInfo.getUniqueId();
  if (Platform.OS === 'ios') {
    id = id.replace(/-/g, '');
  }

  const now = new Date();
  const parts = [
    now.getDate().toString().padStart(2, '0'),
    (now.getMonth() + 1).toString().padStart(2, '0'),
    now.getFullYear().toString().slice(-2),
    now.getHours().toString().padStart(2, '0'),
    now.getMinutes().toString().padStart(2, '0'),
    now.getSeconds().toString().padStart(2, '0'),
    now.getMilliseconds().toString().padStart(3, '0'),
  ];

  const timestamp = parts.join('');
  let combined = (id + timestamp).replace(/-/g, '');

  // Ensure exactly 32 characters
  if (combined.length > 32) {
    combined = combined.slice(0, 32);
  } else if (combined.length < 32) {
    const randomDigit = Math.floor(Math.random() * 10);
    combined = combined.padEnd(32, `${randomDigit}`);
  }
  return combined;
};


import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import {
    ACCEPT,
    APIMETHODS,
    BEARER_VALUE,
    CONTENT_TYPE,
    TOKEN,
} from '../utils/constants';
import Strings from '../utils/Strings';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { Alert } from 'react-native';

// export const getPartsDataAync = async (PartsObj) => {
// const {
//   itemNo,           // default to empty string if undefined
//   wono,                  // no default, will take from PartsObj.wono
//   reference_id,
//   reference_type
// } = PartsObj;

//   const wareHouseCodeValue = useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];
//   const network = await InternetConnectionCheck();
//   const query = itemNo ? `&itemNo=${itemNo}` : '' 
//   console.log(query,wareHouseCodeValue,'wareHouseCodeValuewareHouseCodeValue')
//   try {
//     if (network) {

//       const response = await fetch(
//         // Environment.middleWareUrl + `/PartsAndLabour/Item/Browse?whsCode=${wareHouseCodeValue}&wono=${wono}&reference_id=${reference_id}&reference_type=${reference_type}${query}`,
//            Environment.middleWareUrl + `/PartsAndLabour/Item/List?itemNo=${query}&whsCode=${wareHouseCodeValue}&pageNo=1&pageSize=100`,
//         {
//           method: APIMETHODS.GET,
//           headers: {
//             'Content-Type': CONTENT_TYPE,
//             Accept: ACCEPT,
//             Authorization: `${BEARER_VALUE} ${getToken()}`,
//           },
//         },
//       );
//       if (!response.ok) {
//         throw new Error('Failed to fetch parts');
//       }
//       const resJson = await response.json();
//       console.log(resJson,'resJsonresJson')
//       return resJson;
//     }
//   } catch (error) {
//     throw error;
//   }
// };



// export const addPartToCartApi = async inpObj => {
//   try {

//     const response = await fetch(
//       Environment.middleWareUrl + '/PartsAndLabour/PartsCreate',
//       {
//         method: APIMETHODS.POST,
//         headers: {
//           'Content-Type': CONTENT_TYPE,
//           Accept: ACCEPT,
//           Authorization: `Bearer ${getToken()}`,
//         },
//         body: JSON.stringify(inpObj),
//       },
//     );

//     // Read raw response
//     const rawText = await response.text();

//     console.log('addPartToCartApi response:',JSON.parse(rawText));

//     // Handle no-content responses
//     if (!rawText || !rawText.trim()) {
//       return {
//         success: false,
//         message: 'Empty response from server',
//       };
//     }

//     // Handle HTTP errors
//     if (!response.ok) {
//       console.error('Add part failed:', response.status, rawText);
//       return {
//         success: false,
//         message: rawText,
//       };
//     }

//     // Safe JSON parsing
//     try {
//       return JSON.parse(rawText);
//     } catch (parseError) {
//       console.error('Invalid JSON in addPartToCartApi:', rawText);
//       return {
//         success: false,
//         message: 'Invalid server response',
//       };
//     }
//   } catch (error) {
//     console.error('addPartToCartApi crashed:', error);
//     return {
//       success: false,
//       message: 'Network or unexpected error',
//     };
//   }
// };

export const getPartsDataAync = async (PartsObj, pageNo = 1, pageSize = 20) => {
  const {
    itemNo = '',
    wono,
    reference_id,
    reference_type
  } = PartsObj;

  const wareHouseCodeValue =
    useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];

  const network = await InternetConnectionCheck();

  const query = itemNo ? `&itemNo=${itemNo}` : '';

  try {
    if (network) {
      const response = await fetch(
        Environment.middleWareUrl +
          `/PartsAndLabour/Item/List?whsCode=${wareHouseCodeValue}${query}&pageNo=${pageNo}&pageSize=${pageSize}`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch parts');
      }

      const resJson = await response.json();
      return resJson;
    }
  } catch (error) {
    throw error;
  }
};

export const addPartToCartApi = async inpObj => {
  console.log(inpObj,'inpObjinpObjinpObjinpObj')
  try {

    const response = await fetch(
      Environment.middleWareUrl + '/PartsAndLabour/PartsCreate',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(inpObj),
      },
    );

    const rawText = await response?.text();

    if (!rawText || !rawText.trim()) {
      return {
        success: false,
        message: 'Empty response from server',
      };
    }


    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      console.error('Invalid JSON:', rawText);
      return {
        success: false,
        message: 'Invalid server response',
      };
    }

    // Handle vt_response inside array
    if (parsed?.data && Array.isArray(parsed?.data)) {
      parsed?.data?.forEach(item => {
        try {
          const vt = JSON.parse(item?.vt_response);
          if (vt?.success === false) {
            Alert.alert(
              'Error',
              vt?.message || 'VT response failed'
            );
          }
        } catch (e) {
          console.error('Invalid vt_response:', item.vt_response);
        }
      });
    }
console.log(parsed,'akjsdhkajsdkjas')
    return parsed;

  } catch (error) {
    console.error('addPartToCartApi crashed:', error);
    return {
      success: false,
      message: 'Network or unexpected error',
    };
  }
};

//old api call 
// export const getRegistryDataAync = async (PartsObj) => {

// const {          // default to empty string if undefined
//   whsCode,
//   wono,                  // no default, will take from PartsObj.wono
//   reference_id,
//   reference_type
// } = PartsObj;

//   const network = await InternetConnectionCheck();
//   try {
//     if (network) {

//       const response = await fetch(
//         Environment.middleWareUrl + `/PartsAndLabour/Item/WoBrowse?wono=${wono}&reference_id=${reference_id}&reference_type=${reference_type}&whsCode=${whsCode}`,

    
//         {
//           method: APIMETHODS.GET,
//           headers: {
//             'Content-Type': CONTENT_TYPE,
//             Accept: ACCEPT,
//             Authorization: `${BEARER_VALUE} ${getToken()}`,
//           },
//         },
//       );
//       if (!response.ok) {
//         throw new Error('Failed to fetch contacts');
//       }
//       const resJson = await response.json();
//       return resJson;
//     } else {

//     }
//   } catch (error) {
//     throw error;
//   }
// };


//---------------------------new Ge apicall
export const getRegistryDataAync = async (interfaceNumber) => {
// console.log(PartsObj,'askjhdaksjgdkjsg')
console.log(interfaceNumber,'interfaceNumberinterfaceNumber')
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await fetch(
           Environment.middleWareUrl + `/PartsAndLabour/PartList/ServiceOrder?interface_number=${interfaceNumber}`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch registry');
      }
      const resJson = await response.json();
      console.log(resJson,'resJsonresJsontest')
      return resJson;
    } else {

    }
  } catch (error) {
    console.log(error,'jasdjasgdhsagh')
    throw error;
  }
};



export const deletePartApi = async ({ wono, itemNo, reference_id, reference_type, line_item_id }) => {
  try {

    const whsCode = useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];

    const url =
      `${Environment.middleWareUrl}/PartsAndLabour/Item/DeleteItemWo` +
      `?itemNo=${itemNo}&wono=${wono}&reference_id=${reference_id}&reference_type=${reference_type}&whsCode=${whsCode}&line_item_id=${line_item_id}`;

      console.log(`?itemNo=${itemNo}&wono=${wono}&reference_id=${reference_id}&reference_type=${reference_type}&whsCode=${whsCode}&line_item_id=${line_item_id}`,'jagsdjasg')
    const response = await ReactNativeBlobUtil.fetch(
      APIMETHODS.DELETE,
      url,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      }
    );

    const json = await response.json();
console.log(json,'jsonjsonjson')
    return json;

  } catch (error) {
    return { success: false, error: error.message };
  }
};




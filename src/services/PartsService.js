import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import {
    ACCEPT,
    APIMETHODS,
    BEARER_VALUE,
    CONTENT_TYPE,
    TOKEN,
} from '../utils/constants';
import Strings from '../utils/Strings';
import { getUserFromStorageAsync } from './LocalStorage';
import RNFetchBlob from 'rn-fetch-blob';

export const getPartsDataAync = async (PartsObj) => {
const {
  itemNo,           // default to empty string if undefined
  whsCode,
  wono,                  // no default, will take from PartsObj.wono
  reference_id,
  reference_type
} = PartsObj;
console.log(PartsObj,'PartsObjPartsObj')

  const network = await InternetConnectionCheck();
  const query = itemNo ? `&itemNo=${itemNo}` : '' 
  try {
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);

      const response = await fetch(
        Environment.middleWareUrl + `/PartsAndLabour/Item/Browse?whsCode=${whsCode}&wono=${wono}&reference_id=${reference_id}&reference_type=${reference_type}${query}`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch parts');
      }
      const resJson = await response.json();
      console.log(resJson,'resJsonresJsonresJson')
      return resJson;
    }
  } catch (error) {
    throw error;
  }
};



export const getSerialPartsDataAync = async (SerialPartsObj) => {

  const network = await InternetConnectionCheck();
        const wareHouseCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
  const query = SerialPartsObj?.part_number ? SerialPartsObj?.part_number : '' 
  try {
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);

      const response = await fetch(
        Environment.middleWareUrl + `/PartsAndLabour/Get/Part/Serial?partNumber=${query}&whsCode=${wareHouseCode}`,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch serialparts');
      }
      const resJson = await response.json();
      return resJson;
    }
  } catch (error) {
    throw error;
  }
};


export const addPartToCartApi = async inpObj => {
  console.log(inpObj,'inpObjinpObjinpObj')
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      Environment.middleWareUrl + '/PartsAndLabour/PartsCreate',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(inpObj),
      },
    );

    // Read raw response
    const rawText = await response.text();

    console.log(rawText,'rawTextrawTextrawText')

    // Handle no-content responses
    if (!rawText || !rawText.trim()) {
      return {
        success: false,
        message: 'Empty response from server',
      };
    }

    // Handle HTTP errors
    if (!response.ok) {
      console.error('Add part failed:', response.status, rawText);
      return {
        success: false,
        message: rawText,
      };
    }

    // Safe JSON parsing
    try {
      return JSON.parse(rawText);
    } catch (parseError) {
      console.error('Invalid JSON in addPartToCartApi:', rawText);
      return {
        success: false,
        message: 'Invalid server response',
      };
    }
  } catch (error) {
    console.error('addPartToCartApi crashed:', error);
    return {
      success: false,
      message: 'Network or unexpected error',
    };
  }
};




export const getRegistryDataAync = async (PartsObj) => {

const {          // default to empty string if undefined
  whsCode,
  wono,                  // no default, will take from PartsObj.wono
  reference_id,
  reference_type
} = PartsObj;

  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);

      const response = await fetch(
        Environment.middleWareUrl + `/PartsAndLabour/Item/WoBrowse?wono=${wono}&reference_id=${reference_id}&reference_type=${reference_type}&whsCode=${whsCode}`,

    
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }
      const resJson = await response.json();
      return resJson;
    } else {

    }
  } catch (error) {
    throw error;
  }
};



export const deletePartApi = async ({ wono, itemNo, reference_id, reference_type }) => {
  try {

    const token = await getUserFromStorageAsync(TOKEN);
    const whsCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);

    const url =
      `${Environment.middleWareUrl}/PartsAndLabour/Item/DeleteItemWo` +
      `?itemNo=${itemNo}&wono=${wono}&reference_id=${reference_id}&reference_type=${reference_type}&whsCode=${whsCode}`;

    const response = await RNFetchBlob.config({ trusty: true }).fetch(
      APIMETHODS.DELETE,
      url,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      }
    );

    const json = await response.json();

    return json;

  } catch (error) {
    return { success: false, error: error.message };
  }
};




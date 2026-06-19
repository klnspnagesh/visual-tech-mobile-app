
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import {
    ACCEPT,
    APIMETHODS,
    BEARER_VALUE,
    CONTENT_TYPE
} from '../utils/constants';
import Strings from '../utils/Strings';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { Alert } from 'react-native';


export const getPartsDataAync = async (PartsObj, pageNo = 1, pageSize = 20) => {
  console.log('[getPartsDataAync] called with:', { PartsObj, pageNo, pageSize });

  const {
    itemNo = '',
    warehouseList = false,
  } = PartsObj;

  console.log('[getPartsDataAync] destructured:', { itemNo, warehouseList });

  const wareHouseCodeValue = warehouseList
    // ? 0
    // : useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];

  console.log('[getPartsDataAync] wareHouseCodeValue:', wareHouseCodeValue);

  const network = await InternetConnectionCheck();
  console.log('[getPartsDataAync] network available:', network);

  const query = itemNo ? `&itemNo=${itemNo}` : '';

  try {
    if (network) {
      const url = Environment.middleWareUrl + `/PartsAndLabour/Item/List?whsCode=${wareHouseCodeValue}${query}&pageNo=${pageNo}&pageSize=${pageSize}&warehouseList=${warehouseList}`;
      console.log('[getPartsDataAync] request url:', url);

      const response = await fetch(
        url,
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
        }
      );

      console.log('[getPartsDataAync] response status:', response.status, response.ok);

      if (!response.ok) {
        throw new Error('Failed to fetch parts');
      }

      const resJson = await response.json();
      console.log('[getPartsDataAync] response data:', resJson);
      return resJson;
    }
  } catch (error) {
    console.log('[getPartsDataAync] error:', error);
    throw error;
  }
};

export const addPartToCartApi = async inpObj => {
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
    return parsed;

  } catch (error) {
    console.error('addPartToCartApi crashed:', error);
    return {
      success: false,
      message: 'Network or unexpected error',
    };
  }
};


//---------------------------new Ge apicall
export const getRegistryDataAync = async (interfaceNumber) => {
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
      return resJson;
    } else {

    }
  } catch (error) {
    throw error;
  }
};



export const deletePartApi = async ({
  wono,
  itemNo,
  reference_id,
  reference_type,
  line_item_id,
}) => {
  try {
    const whsCode =
      useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];
 
    const url =
      `${Environment.middleWareUrl}/PartsAndLabour/Item/DeleteItemWo` +
      `?itemNo=${encodeURIComponent(itemNo)}` +
      `&wono=${wono}` +
      `&reference_id=${reference_id}` +
      `&reference_type=${reference_type}` +
      `&whsCode=${whsCode}` +
      `&line_item_id=${line_item_id}`;
 
    const response = await ReactNativeBlobUtil.fetch(
      APIMETHODS.DELETE,
      url,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      }
    );
 
    const resJson = await response.json();
    return resJson; // 🔴 FIXED (you were returning undefined "json")
  } catch (error) {
    return { success: false, error: error.message };
  }
};




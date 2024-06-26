import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import db from '../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import NetInfo from '@react-native-community/netinfo';
import {updateCustomerInLocal} from '../sqlDatabase/LocalDbComponents/DbCustomer';
import Strings from '../utils/Strings';

export const getCustomersAsync = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer where sponsor_id=?',
        [sponsor_id],
        (_, {rows}) => {
          const customersArray = [];
          for (let i = 0; i < rows.length; i++) {
            customersArray.push(rows.item(i));
          }
          resolve(customersArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getCustomersOnlineAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(DEV_NINEPACK_URL + '/customer', {
      method: APIMETHODS.GET,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`,
      },
    });
    if (!response.ok) {
      throw new Error('Failed to fetch contacts');
    }
    const resJson = await response.json();

    return resJson;
  } catch (error) {
    throw error;
  }
};

export const CustomerContactAsyn = async data => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const url = 'https://dev-api.9packsoftware.com/customer/contact/add';
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('error create contact');
    }
    const responseData = await response.json();

    return responseData;
  } catch (error) {
    throw error;
  }
};

export const CreateDuplicateAsyn = async data => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const url =
      'https://dev-api.9packsoftware.com/workorder/duplicate/workorder';
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('error create Wo');
    }
    const responseData = await response.json();

    return responseData;
  } catch (error) {
    throw error;
  }
};

export const customerEditFunAsync = async (customerData, addtionalFields) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  try {
    if (isConnected) {
      const inpObj = {
        customer_id: customerData?.customer_id,
        customer_name: customerData?.name,
        email: customerData?.email,
        customer_phone: customerData?.telephone,
        contact_name: '',
        contact_phone: '',
        contact_email: '',
        contact_department: '',
        address: customerData?.address,
        address2: customerData?.address2 || '',
        city: customerData?.city,
        state: '',
        country: '',
        zip_code: '',
        customer_additional_fields: addtionalFields,
      };
      const token = await getUserFromStorageAsync(TOKEN);
      await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          DEV_NINEPACK_URL + '/customer',
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },

          JSON.stringify(inpObj),
        )
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(_err => {});
    }
    const updateCustomerInLDB = await updateCustomerInLocal(
      customerData,
      addtionalFields,
    );
    return {success: true, data: updateCustomerInLDB};
  } catch (error) {}
};

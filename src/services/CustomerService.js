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

export const getCustomerPrimaryContactbyId = async Id => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM customer where customer_id=?',
          [Id],
          async (_, {rows}) => {
            const customersContactArray = [];
            for (let i = 0; i < rows.length; i++) {
              customersContactArray.push(rows.item(i));
            }
            console.log(customersContactArray, 'linetesttt');
            if (customersContactArray.length > 0) {
              resolve(customersContactArray);
            } else {
              if (isConnected) {
                const token = await getUserFromStorageAsync(TOKEN);
                const response = await fetch(
                  DEV_NINEPACK_URL + `/customer/${Id}`,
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

                resolve(resJson);
              }
            }
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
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
    const url = DEV_NINEPACK_URL + '/customer/contact/add';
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
      'https://vtapi-dev.azurewebsites.net/workorder/duplicate/workorder';
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data),
    });
    const responseData = await response.json();

    return responseData;
  } catch (error) {
    throw error;
  }
};

// export const CreateDuplicateAsyn = async data => {
//   try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const headers = {
//       'Content-Type': 'application/json',
//       Accept: 'application/json',
//       Authorization: `Bearer ${token}`,
//     };
//     const url =
//       'https://vtapi-dev.azurewebsites.net/workorder/duplicate/workorder';
//     const response = await fetch(url, {
//       method: 'POST',
//       headers: headers,
//       body: JSON.stringify(data),
//     });

//     if (!response.ok) {
//       throw new Error('error create Wo');
//     }
//     const responseData = await response.json();
//     return responseData;
//   } catch (error) {
//     throw error;
//   }
// };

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

export const getContactId = async () => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      return new Promise((resolve, reject) => {
        let maxContactId = 0;

        // Fetch max contact_id from SQLite database
        db.transaction(tx => {
          tx.executeSql(
            'SELECT MAX(contact_id) AS maxId FROM contact',
            [],
            (_tx, result) => {
              maxContactId = result.rows.item(0).maxId || 0;
              const newContactId = maxContactId + 1;

              resolve({data: newContactId});
            },
            error => {
              reject(error); // Reject if there's an error in the SQL execution
            },
          );
        });
      });
    } else {
      throw new Error('No network connection');
    }
  } catch (error) {
    throw error;
  }
};

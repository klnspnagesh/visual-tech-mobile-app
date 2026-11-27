
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { middlewareApi } from './ApiClient';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';
import NetInfo from '@react-native-community/netinfo';
import Environment from '../config/Environment';
import { tableName, transactionType } from '../utils/constants';
import {
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { upsertRegistryCartItems } from '../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { generateUuiduuidv4 } from './Uuid';


export const getWarehouseListByTech = async () => {
  const sponsorId = useLoginDetailsStore.getState()[Strings.SPONSOR];
  const techCode = useLoginDetailsStore.getState()[Strings.TECH_ID];
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.get(`/Maintenance/GetWhsCodeByTech?techCode=${techCode}&sponsorid=${sponsorId}`);
      return response.data;
    }
  } catch (error) {
    throw error;
  }
};

export const getPartsDataAync = async (PartsObj) => {
  const whsCode = useLoginDetailsStore.getState()[Strings.WAREHOUSECODE];
  const {
    itemNo = '',
    warehouseList = false,
    WarehouseCode = whsCode,
    pageNo = 1,
    customer_interface_number,
    pageSize = 500,
    inHandCount = true,
    // Optional "Search by" (part_number / description / mfg); '' = every field, and nothing is sent.
    searchBy = '',
  } = PartsObj;


  const network = await InternetConnectionCheck();

  try {
    if (network) {
        // Encoded: the search matches part number, description and mfg code / description, so it can hold
        // spaces, "&", "#", "+" or a quote (6710A-E 48") -- sent raw, those cut the query string short.
        const path = `/PartsAndLabour/Item/List?itemNo=${encodeURIComponent(itemNo)}&whsCode=${WarehouseCode}&custNo=${customer_interface_number}&pageNo=${pageNo}&pageSize=${pageSize}&warehouseList=${warehouseList}&isInhandCount=${inHandCount}` +
          (itemNo && searchBy ? `&searchBy=${encodeURIComponent(searchBy)}` : '');

      const response = await middlewareApi.get(path);
      return response?.data;
    }
  } catch (error) {
    throw error;
  }
};

export const addPartToCartApi = async inpObj => {
  try {
    const response = await middlewareApi.post('/PartsAndLabour/PartsCreate', inpObj);

    // HTTP 2xx with empty body is a valid success (e.g. decrement/update operations)
    if (response.data === '' || response.data === undefined || response.data === null) {
      return { success: true };
    }

    // // Handle vt_response inside array
    // if (parsed?.data && Array.isArray(parsed?.data)) {
    //   parsed?.data?.forEach(item => {
    //     try {
    //       const vt = JSON.parse(item?.vt_response);
    //       if (vt?.success === false) {
    //         Alert.alert(
    //           'Error',
    //           vt?.message || 'VT response failed'
    //         );
    //       }
    //     } catch (e) {
    //       console.error('Invalid vt_response:', item.vt_response);
    //     }
    //   });
    // }
    return response.data;

  } catch (error) {
    return {
      success: false,
      message: 'Network or unexpected error',
    };
  }
};


// Offline-aware wrapper around addPartToCartApi, mirroring TagService.postTagsAsync:
// when there's no connectivity (or the request fails), the save is queued in the
// generic Transactions table and replayed by TransactionUploader once reconnected,
// instead of being lost.
export const savePartsToCartAsync = async (payload, uuid) => {
  let transaction_object;
  let isConnected;
  try {
    isConnected = await NetInfo.fetch().then(state => state.isConnected);

    transaction_object = {
      table_name: tableName?.parts_cart,
      transaction_type: transactionType?.TYPE_ADD,
      server_sync: false,
      client_id: uuid,
      request_uri: Environment.middleWareUrl + '/PartsAndLabour/PartsCreate',
      transaction_data: JSON.stringify(payload),
      priority: priorityValc(transactionType?.TYPE_ADD),
    };

    if (!isConnected) {
      await insertTransactionFromObject(transaction_object, null, isConnected);
      await upsertRegistryCartItems(payload?.[0]?.wono, payload, uuid);
      return { success: true, offline: true };
    }

    const response = await addPartToCartApi(payload);
    if (response?.success !== false) {
      await insertTransactionFromObject(
        { ...transaction_object, server_sync: true },
        null,
        isConnected,
      );
    } else {
      // Server rejected the add — queue it for retry same as the offline
      // branch above, and stage the local placeholder row too, otherwise the
      // part silently vanishes from the cart UI until TransactionUploader
      // eventually replays the queued transaction.
      await insertTransactionFromObject(transaction_object, null, isConnected);
      await upsertRegistryCartItems(payload?.[0]?.wono, payload, uuid);
    }
    return response;
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object, null, isConnected);
      await upsertRegistryCartItems(payload?.[0]?.wono, payload, uuid);
    }
    return { success: true, offline: true };
  }
};

// Offline-aware wrapper around addPartToCartApi for editing an EXISTING registry
// cart line (the quantity/serial-check changes Registry.jsx's increment/decrement
// + Save button send) — distinct from savePartsToCartAsync above, which is for
// staging a brand-new catalog item that has no server line_item_id yet. An
// existing line already has one, so there's no local placeholder row to stage in
// registry_cart; the edit is only queued for retry. See
// DbRegistryCart.applyRegistryCartChangesToSnapshot for how the offline UI keeps
// showing the edited quantity/serials until this replays.
export const saveRegistryCartChangesAsync = async (payload) => {
  let transaction_object;
  let isConnected;
  try {
    isConnected = await NetInfo.fetch().then(state => state.isConnected);

    transaction_object = {
      table_name: tableName?.parts_cart,
      transaction_type: transactionType?.TYPE_ADD,
      server_sync: false,
      client_id: await generateUuiduuidv4(),
      request_uri: Environment.middleWareUrl + '/PartsAndLabour/PartsCreate',
      transaction_data: JSON.stringify(payload),
      priority: priorityValc(transactionType?.TYPE_ADD),
    };

    if (!isConnected) {
      await insertTransactionFromObject(transaction_object, null, isConnected);
      return { success: true, offline: true };
    }

    const response = await addPartToCartApi(payload);
    if (response?.success !== false) {
      await insertTransactionFromObject(
        { ...transaction_object, server_sync: true },
        null,
        isConnected,
      );
      return response;
    }
    await insertTransactionFromObject(transaction_object, null, isConnected);
    return { success: true, offline: true };
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object, null, isConnected);
    }
    return { success: true, offline: true };
  }
};

//---------------------------new Ge apicall
export const getRegistryDataAync = async (interfaceNumber) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.get(`/PartsAndLabour/PartList/ServiceOrder?interface_number=${interfaceNumber}`);
      return response.data;
    } else {

    }
  } catch (error) {
    throw error;
  }
};



const buildDeleteItemWoPath = ({
  wono,
  itemNo,
  reference_id,
  reference_type,
  line_item_id,
  whsCode,
  lineStatus,
}) =>
  `/PartsAndLabour/Item/DeleteItemWo` +
  `?itemNo=${encodeURIComponent(itemNo)}` +
  `&wono=${wono}` +
  `&reference_id=${reference_id}` +
  `&reference_type=${reference_type}` +
  `&whsCode=${whsCode}` +
  `&line_item_id=${line_item_id}` +
  (lineStatus ? `&lineStatus=${encodeURIComponent(lineStatus)}` : '');

export const deletePartApi = async (delObj) => {
  try {
    const response = await middlewareApi.delete(buildDeleteItemWoPath(delObj));

    return response.data;
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Offline-aware wrapper around deletePartApi, mirroring NotesService.deleteNoteAsync:
// a part that's already synced to the server has no local row to just drop (unlike
// a still-pending add, see CartList.deleteApiCallHandler), so when there's no
// connectivity (or the request fails) the delete is queued in the generic
// Transactions table under its own delete-marker table_name and replayed by
// TransactionUploader once reconnected, instead of silently failing.
export const deletePartAsync = async (delObj) => {
  const requestUrl = Environment.middleWareUrl + buildDeleteItemWoPath(delObj);
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  const uuidNo = await generateUuiduuidv4();
  const transaction_object = {
    table_name: tableName?.parts_cart_delete,
    transaction_type: transactionType?.TYPE_DELETE,
    server_sync: false,
    client_id: uuidNo,
    request_uri: requestUrl,
    transaction_data: JSON.stringify(delObj),
    priority: priorityValc(transactionType?.TYPE_DELETE),
  };

  if (!isConnected) {
    try {
      await insertTransactionFromObject(transaction_object, null, isConnected);
      return { success: true, offline: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  try {
    const response = await deletePartApi(delObj);
    if (response?.success !== false) {
      await insertTransactionFromObject(
        { ...transaction_object, server_sync: true },
        null,
        isConnected,
      );
      return response;
    }
    await insertTransactionFromObject(transaction_object, null, isConnected);
    return { success: true, offline: true };
  } catch (error) {
    await insertTransactionFromObject(transaction_object, null, isConnected);
    return { success: true, offline: true };
  }
};




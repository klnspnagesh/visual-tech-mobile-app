
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { middlewareApi } from './ApiClient';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';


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
  } = PartsObj;


  const network = await InternetConnectionCheck();

  try {
    if (network) {
        const path = `/PartsAndLabour/Item/List?itemNo=${itemNo}&whsCode=${WarehouseCode}&custNo=${customer_interface_number}&pageNo=${pageNo}&pageSize=${pageSize}&warehouseList=${warehouseList}&isInhandCount=${inHandCount}`;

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



export const deletePartApi = async ({
  wono,
  itemNo,
  reference_id,
  reference_type,
  line_item_id,
  whsCode,
  lineStatus,
}) => {
  try {

    const path =
      `/PartsAndLabour/Item/DeleteItemWo` +
      `?itemNo=${encodeURIComponent(itemNo)}` +
      `&wono=${wono}` +
      `&reference_id=${reference_id}` +
      `&reference_type=${reference_type}` +
      `&whsCode=${whsCode}` +
      `&line_item_id=${line_item_id}` +
      (lineStatus ? `&lineStatus=${encodeURIComponent(lineStatus)}` : '');

    const response = await middlewareApi.delete(path);

    return response.data;
  } catch (error) {
    return { success: false, error: error.message };
  }
};




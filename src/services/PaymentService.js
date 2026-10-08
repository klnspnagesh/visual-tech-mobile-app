import { middlewareApi } from './ApiClient';

export const getAdditionalChargeFields = async (interfaceNumber) => {
  const response = await middlewareApi.get(
    `/WorkOrder/GetAdditionalChargeFields?interface_number=${interfaceNumber}`,
  );
  return response.data;
};

export const postAdditionalChargeFields = async (requestBody) => {
  const response = await middlewareApi.post('/WorkOrder/WorkOrderPayment', requestBody);
  const data = response.data;
  return data;
};

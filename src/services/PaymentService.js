import { middleWareUrl, CONTENT_TYPE, ACCEPT, APIMETHODS, BEARER_VALUE } from '../utils/constants';
import { getToken } from '../store/globalStore';

export const getAdditionalChargeFields = async (interfaceNumber) => {
  const url = `${middleWareUrl}/WorkOrder/GetAdditionalChargeFields?interface_number=${interfaceNumber}`;
  const response = await fetch(url, {
    method: APIMETHODS.GET,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`,
    },
  });
  if (!response.ok) {
    throw new Error('Failed to fetch additional charge fields');
  }
  const data = await response.json();
  console.log('getAdditionalChargeFields response:', data);
  return data;
};

export const postAdditionalChargeFields = async (requestBody) => {
  const url = `${middleWareUrl}/WorkOrder/WorkOrderPayment`;
  const response = await fetch(url, {
    method: APIMETHODS.POST,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`,
    },
    body: JSON.stringify(requestBody)
  });
  if (!response.ok) {
    throw new Error('Failed to fetch additional charge fields');
  }
  const data = await response.json();
  console.log('yrgdyfhgbdrhgfbchrdfc', data);
  return data;
};
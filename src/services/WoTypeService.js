import db from '../sqlDatabase/SqliteMainDb';
import Environment from '../config/Environment';
import { getToken } from '../store/globalStore';


export const getStatusListAsync = async () => {
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${getToken()}`,
    };
    const url = Environment.ninePackUrl + '/maintenance/workorder/status/fetch';
    const response = await fetch(url, {
      method: 'GET',
      headers: headers,
    });

    if (!response.ok) {
      throw new Error('error');
    }
    const responseData = await response.json();

    return responseData;
  } catch (error) {
    throw error;
  }
};


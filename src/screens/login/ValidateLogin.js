import {loginAsync} from '../../services/AuthService';

export const LoginValidation = async (username, password, companyId) => {
  console.log(username, password, companyId, 'line4');
  if (
    companyId.length === 0 ||
    username.length === 0 ||
    password.length === 0
  ) {
    return false; // Invalid input, return false
  } else {
    try {
      const res = await loginAsync(username, password, companyId);
      console.log(res, 'line14');
      return res;
    } catch (error) {
      return false;
    } finally {
    }
  }
};

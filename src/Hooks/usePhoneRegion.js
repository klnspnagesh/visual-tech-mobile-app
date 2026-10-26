import {useEffect, useState} from 'react';
import {getSponsorCountry} from '../services/LocalStorage';
import {getCountryCodeFromName} from '../utils/constants';

const DEFAULT_REGION = 'US';

/**
 * ISO region ("US", "IN", ...) of the sponsor's country, for phone validation
 * and formatting. Falls back to US, as CustomerCreation does.
 */
const usePhoneRegion = () => {
  const [region, setRegion] = useState(DEFAULT_REGION);

  useEffect(() => {
    let isActive = true;
    getSponsorCountry()
      .then(sponsorCountry => {
        const resolved = getCountryCodeFromName(sponsorCountry?.country);
        if (isActive && resolved) {
          setRegion(resolved);
        }
      })
      .catch(error => console.error('Error reading sponsor country:', error));
    return () => {
      isActive = false;
    };
  }, []);

  return region;
};

export default usePhoneRegion;

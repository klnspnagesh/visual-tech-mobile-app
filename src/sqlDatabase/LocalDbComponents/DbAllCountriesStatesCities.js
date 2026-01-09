
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import { getCitiesByStateId, getStatesByCountry } from '../../screens/equipment/components/EquipDropDownAPI';
import { getCitiesAync, getCountriesAync, getStatesAync } from '../../services/CountriesStatesCitiesService';
import insertOrReplaceBulkObjects from '../DownloadWoData';

export const localdbAllCountries = async () => {
  try {
    const allCountries = await getCountriesAync();
    console.log(allCountries, 'allCountriesallCountries')
    if (!allCountries?.length) {
      return;
    }

    const resCountries = {
      tableName: 'country',
      objects: allCountries,
    };
 await insertOrReplaceBulkObjects(resCountries);

  } catch (error) {
    console.error("🔥 Unexpected error in localdbAllTechnicians:", error.message);
  }
};

export const localdbAllStates = async (countryId) => {
  try {
    const network = await InternetConnectionCheck();

    let allStates = [];

    if (network) {
      // 🌐 ONLINE
      allStates = countryId
        ? await getStatesAync(countryId)
        : await getStatesAync();


      if (allStates?.length) {
        const resStates = {
          tableName: 'state',
          objects: allStates,
        };

        await insertOrReplaceBulkObjects(resStates);
      }
    } else {
      // 📦 OFFLINE
      allStates = await getStatesByCountry(countryId);
    }

    return allStates;

  } catch (error) {
    console.error('🔥 Unexpected error in localdbAllStates:', error.message);
    return [];
  }
};



export const localdbAllCities = async (stateId) => {
  try {
    const network = await InternetConnectionCheck();
    let allCities = [];

    if (network) {
      // 🌐 ONLINE
      allCities = stateId
        ? await getCitiesAync(stateId)
        : await getCitiesAync();


      if (allCities?.length) {
        const resCities = {
          tableName: 'city',
          objects: allCities,
        };

        await insertOrReplaceBulkObjects(resCities);
      }
    } else {
      // 📦 OFFLINE
      allCities = await getCitiesByStateId(stateId);
    }

    return allCities;

  } catch (error) {
    console.error('🔥 Unexpected error in localdbAllCities:', error.message);
    return [];
  }
};



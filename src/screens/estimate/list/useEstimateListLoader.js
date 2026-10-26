import {useEffect} from 'react';
import useEstimateStore from '../store/useEstimateStore';
import {refreshEstimatesFromDb} from '../data/estimateLocalData';

/**
 * Loads estimates from the local DB once per session - not on every focus.
 * Creates/edits update the store directly (storeServerEstimate), so coming
 * back from another screen needs no reload. Returns the reload for
 * pull-to-refresh.
 */
const useEstimateListLoader = () => {
  useEffect(() => {
    if (!useEstimateStore.getState().hasLoaded) {
      refreshEstimatesFromDb();
    }
  }, []);
  return refreshEstimatesFromDb;
};

export default useEstimateListLoader;

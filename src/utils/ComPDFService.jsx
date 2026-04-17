import { ComPDFKit } from '@compdfkit_pdf_sdk/react_native';
import { getLicense, initLicenseCache } from '../screens/login/pinStore';
import { initializeLicenses } from '../services/AuthService';

let isInitialized = false;
let initPromise = null; // deduplicates concurrent calls

export const initComPDF = () => {
  if (isInitialized) return Promise.resolve(true);
  if (initPromise) return initPromise; // already in-flight, reuse same promise

  initPromise = (async () => {
    try {
      // Step 1: Load from Keychain → memory
      await initLicenseCache();
      let license = getLicense('compdF_LICENS');

      // Step 2: If missing → fetch from API (first install / edge case)
      if (!license) {
        await initializeLicenses();
        await initLicenseCache();
        license = getLicense('compdF_LICENS');      
      }

      if (!license) throw new Error('License missing even after fetch');
      // Step 3: Init SDK
      await ComPDFKit.init_(license);
      isInitialized = true;
      return true;
    } catch (e) {
      console.error('ComPDF init failed', e);
      initPromise = null; // allow retry on next call
    }
  })();

  return initPromise;
};

export const isComPDFInitialized = () => isInitialized;

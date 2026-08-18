import { create } from 'zustand';
import Strings from '../utils/Strings';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAllTableData, clearAsyncStorageExceptMode } from '../sqlDatabase/LocalDbComponents/ClearAllData';
import ReactNativeBlobUtil from 'react-native-blob-util';
import RNFS from 'react-native-fs';
import { Alert, Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { clearLicenseCache, removeAllLicenseKeys } from '../screens/login/pinStore';
import { clockInOut } from '../services/StatusChangeService';
import { setPendingClockOut } from './TimesheetClockInStore';

export const useAuthStore = create((set) => ({
  token: null,
  setToken: (token) => set({ token }),
  isOfflineSyncing: false,
  setIsOfflineSyncing: (value) => set({ isOfflineSyncing: value }),
  preferences: {
    work_order: [],
    equipment: [],
    customer: [],
    contact: []
  },
  setPrefrences: (payload) =>
  set(state => ({
    preferences: {
      ...state.preferences,
      ...payload,
    },
  })),
}));
let token = useAuthStore.getState().token;

useAuthStore.subscribe(
  state => state.token,
  newToken => {
    token = newToken;
  }
);

export const getToken = () => token;

export const setToken = (newToken) => {
  useAuthStore.getState().setToken(newToken);
  token = newToken;
};

export const setPrefrences = (payload) => {
  useAuthStore.getState().setPrefrences(payload);
};

export const setIsOfflineSyncing = (payload) => {
  useAuthStore.getState().setIsOfflineSyncing(payload)
}

//
// 📦 LOGIN DETAILS STORE (persisted)
//

const initialLoginDetails = {
  create_work_order: false,
  create_equipment: false,
  create_contact: false,
  enabled_training: false,

  [Strings.TECHEMAIL]: "",
  [Strings.VIEWLIMIT]: 0,
  [Strings.SPONSOR]: 0,
  [Strings.TECH_ID]: "",
  [Strings.PSWD]: "",
  [Strings.COMPANYID]: 0,
  [Strings.EMPID]: "",
  [Strings.TECH_AVATAR]: "",
  [Strings.TECH_NAME]: "",
  [Strings.USER_ID]: "",
  [Strings.WAREHOUSECODE]: "",
  [Strings.USERINTERFACENUMBER]: null,
  [Strings.DIVISION_COUNTRY]: "",
  [Strings.DEVICE_ID]:"",
  [Strings.PHONENBR]:"",
  [Strings.SPONSOR_COUNTRY]: "",
};

export const useLoginDetailsStore = create(
  persist(
    (set) => ({
      ...initialLoginDetails,

      setLoginDetails: (loginData) =>
        set((state) => ({
          ...state,
          ...loginData,
        })),

      clearLoginDetails: () =>
        set(() => ({ ...initialLoginDetails })),
    }),
    {
      name: 'login-details-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);


export const useRolePermissionsStore = create(
  persist(
    (set) => ({
      rolePermissions: {},

      setRolePermissions: (permissions) =>
        set(() => ({
          rolePermissions: permissions ?? {},
        })),

      clearRolePermissions: () =>
        set(() => ({
          rolePermissions: {},
        })),
    }),
    {
      name: 'role-permissions-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export const setRolePermissions = (permissions) => {
  useRolePermissionsStore.getState().setRolePermissions(permissions);
};

export const useNoteTypeList = create(
  persist(
    (set) => ({
      noteTypeList: [],

      setNoteTypeList: (list) =>
        set(() => ({
          noteTypeList: list,
        })),

      clearNoteTypeList: () =>
        set(() => ({
          noteTypeList: [],
        })),
    }),
    {
      name: 'note-type-list',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);



const storage = createMMKV({
  id: 'visual-tech-storage',
});

export const mmkvStorage = {
  setItem: (name, value) => {
    storage.set(name, value);
  },

  getItem: (name) => {
    return storage.getString(name) ?? null;
  },

  removeItem: (name) => {
    storage.delete(name);
  },
};


// Login navigation flow and Passcode Store (persisted)
export const useGlobalSessionStore = create(
  persist(
    (set) => ({
      // --- States ---
      isLoggedIn: false,
      isPasscodeVerified: false,
      isSetPasscode: false, // <-- NEW: Tracks if the user has a PIN on file
      isChangePasscode: false,
      // --- Actions ---
      login: () => 
        set({ 
          isLoggedIn: true, 
          isPasscodeVerified: false 
          // Note: we do NOT touch isSetPasscode here, it reads from disk memory
        }),

      // Call this when they finish creating their new PIN on the CreatePinScreen
      completePinSetup: () => 
        set({ 
          isSetPasscode: true, 
          isPasscodeVerified: true // Let them straight into the app after creation
        }),

      verifyPasscode: () => set({ isPasscodeVerified: true, isChangePasscode:false }),
      lockPasscode: () => set({ isPasscodeVerified: false }),
      changePasscode: () => set({ isPasscodeVerified: false, isChangePasscode:true}),
      setNewPasscode: () => set({ isPasscodeVerified: false, isChangePasscode:false,isSetPasscode:false}),

      logout: async(message) => {
        Alert.alert("logout", JSON.stringify(message))
        set({ 
          isLoggedIn: false, 
          isPasscodeVerified: false,
          isSetPasscode:false,
          isChangePasscode:false, 
          // Optional: leave isSetPasscode true so they don't recreate it on re-login
        })
        useWorkOrderListStore.getState().resetAllWorkOrdersFromStore();
        clearAllTableData() 
        clearAsyncStorageExceptMode()
        removeAllLicenseKeys()
        clearLicenseCache()
        await clockInOut('Clock Out');
        await ReactNativeBlobUtil.fs.unlink(RNFS.CachesDirectoryPath); 
        if (Platform.OS === 'ios'){ await ReactNativeBlobUtil.fs.unlink(RNFS.DocumentDirectoryPath + '/ninepack'); }
        else { await ReactNativeBlobUtil.fs.unlink(RNFS.ExternalDirectoryPath + '/ninepack'); }
        setPendingClockOut(true);             
      }
    }),
    {
      name: 'app-auth-storage',
      storage: createJSONStorage(() => mmkvStorage),
      // CRITICAL: We persist isLoggedIn AND isSetPasscode, but NOT the transient verified flag
      partialize: (state) => ({ 
        isLoggedIn: state.isLoggedIn,
        isSetPasscode: state.isSetPasscode 
      }),
    }
  )
);


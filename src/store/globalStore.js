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
import useEstimateStore from '../screens/estimate/store/useEstimateStore';
import useProposalStore from '../screens/estimate/store/useProposalStore';
import useEstimateCartStore from '../screens/estimate/store/useEstimateCartStore';
import useTaskStore from './UseTaskStore';
import useEquipmentManualsStore from '../screens/equipment/library/EquipmentManualsStore';
import { clearLicenseCache, removeAllLicenseKeys } from '../screens/login/pinStore';
import { clockInOut } from '../services/StatusChangeService';
import { setPendingClockOut } from './TimesheetClockInStore';
import { useWoSignatureStore } from './WoSignatureStore';
import { clearWoStatusSync } from './WoStatusSyncStore';
import { clearThemeColors } from './themeColorStore';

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
  erp_search: false,
  activity_visibility: false,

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
  // Division QR code design from the login's division_preferences
  // (services/QrSettingsService.js). Plain code until a login sets it.
  division_qr: { mode: "off", style: {} },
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

// True when two { path: name } label maps hold the same names (null == null).
const sameLabels = (a, b) => {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => a[k] === b[k]);
};

export const useRolePermissionsStore = create(
  persist(
    (set) => ({
      rolePermissions: {},

      // Separates "not loaded yet" from "loaded, and this role has nothing".
      // Both look like {} otherwise, and screens that build their layout from
      // permissions must not render the pre-load state as a set of denials.
      rolePermissionsLoaded: false,

      // Page names: { "workOrders": "Job", ... } from /api/Permissions/effective,
      // read through usePageTitle / useRenamedText (src/Hooks/usePageNames.js).
      // null = nothing renamed or not loaded: every screen shows built-in text.
      permissionLabels: null,
      permissionLabelsVersion: null,

      // { "parts.card.header": ["warehouse", ...] } - the sponsor's order of a
      // node's children, from the same call; read with usePartsCardLayout
      // (src/screens/Parts/partsCardLayout.js). null = built-in order.
      permissionOrder: null,

      // { permissions, labels, order, version, hasLabels } from fetchRolePermissionBundleAsync.
      // Labels are replaced only when the answer came from the endpoint that
      // carries them; an older-endpoint fallback or a failed fetch (null) keeps
      // the persisted names, so a flaky network never flips titles back and forth.
      setRolePermissionBundle: (bundle) =>
        set((state) => {
          const permissions = bundle?.permissions;
          const next = {
            rolePermissions:
              permissions && typeof permissions === 'object'
                ? permissions
                : state.rolePermissions,
            rolePermissionsLoaded: true,
          };
          if (bundle?.hasLabels) {
            // Same names as before keep the same object, so screens reading
            // page names don't re-render on every refresh.
            const labels = bundle.labels ?? null;
            next.permissionLabels = sameLabels(state.permissionLabels, labels)
              ? state.permissionLabels
              : labels;
            next.permissionLabelsVersion = bundle.version ?? null;
            const order = bundle.order ?? null;
            next.permissionOrder =
              JSON.stringify(state.permissionOrder) === JSON.stringify(order)
                ? state.permissionOrder
                : order;
          }
          return next;
        }),

      setRolePermissions: (permissions) =>
        set((state) => ({
          // An object is the API's answer and is applied as-is - including {},
          // which is a role granted nothing and must read as false everywhere.
          // null/undefined means the fetch never landed (offline, HTTP error),
          // so the persisted copy stands rather than locking the user out.
          rolePermissions:
            permissions && typeof permissions === 'object'
              ? permissions
              : state.rolePermissions,
          rolePermissionsLoaded: true,
        })),

      clearRolePermissions: () =>
        set(() => ({
          rolePermissions: {},
          rolePermissionsLoaded: false,
          permissionLabels: null,
          permissionLabelsVersion: null,
          permissionOrder: null,
        })),
    }),
    {
      name: 'role-permissions-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        rolePermissions: state.rolePermissions,
        permissionLabels: state.permissionLabels,
        permissionLabelsVersion: state.permissionLabelsVersion,
        permissionOrder: state.permissionOrder,
      }),
      onRehydrateStorage: () => (state) => {
        // Rehydration is async, so the flag is raised here rather than in the
        // initial state - and only when something was actually stored.
        if (Object.keys(state?.rolePermissions ?? {}).length > 0) {
          useRolePermissionsStore.setState({ rolePermissionsLoaded: true });
        }
      },
    }
  )
);

export const setRolePermissions = (permissions) => {
  useRolePermissionsStore.getState().setRolePermissions(permissions);
};

export const setRolePermissionBundle = (bundle) => {
  useRolePermissionsStore.getState().setRolePermissionBundle(bundle);
};

export const clearRolePermissions = () => {
  useRolePermissionsStore.getState().clearRolePermissions();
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


export const useSubscribedPackagesStore = create(
  persist(
    (set) => ({
      subscribedPackages: {},
      setSubscribedPackages: (packages) =>
        set({
          subscribedPackages: packages && typeof packages === 'object' ? packages : {},
        }),
      clearSubscribedPackages: () => set({ subscribedPackages: {} }),
    }),
    {
      name: 'subscribed-packages-storage',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({ subscribedPackages: state.subscribedPackages }),
    }
  )
);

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

      // A real schema change was detected (checkAndApplySchemaUpdate) — this
      // only routes back to the full Login screen. Login's mount runs logout(),
      // which clears the tables and storage, and its applyFreshSchema() then
      // drops and rebuilds the tables to the server's current definitions.
      requireFreshLogin: () =>
        set({
          isLoggedIn: false,
          isPasscodeVerified: false,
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
        set({ 
          isLoggedIn: false, 
          isPasscodeVerified: false,
          isSetPasscode:false,
          isChangePasscode:false, 
          // Optional: leave isSetPasscode true so they don't recreate it on re-login
        })
        useWorkOrderListStore.getState().resetAllWorkOrdersFromStore();
        useWoSignatureStore.getState().resetWoSignatures();
        // Status sync icons (red ones are persisted) belong to this user's work orders.
        clearWoStatusSync();
        useEstimateStore.getState().resetEstimates();
        useProposalStore.getState().resetProposals();
        useEstimateCartStore.getState().resetEstimateCarts();
        useTaskStore.getState().resetTasks();
        useEquipmentManualsStore.getState().clearManuals();
        useSubscribedPackagesStore.getState().clearSubscribedPackages();
        // Back to the application default, so the login screen never shows the
        // previous tenant's colours.
        clearThemeColors();
        // The company logo on its own, ahead of the folder unlinks below: if the
        // Caches unlink throws, the ninepack folder (and the previous tenant's logo
        // with it) is never removed, and getCompanyLogoPath still finds it there.
        // Awaited, so it can't race the folder unlinks over the same file.
        await RNFS.unlink(`${Platform.OS === 'ios' ? RNFS.DocumentDirectoryPath : RNFS.ExternalDirectoryPath}/ninepack/CompanyLogo.jpg`).catch(() => {});
        AsyncStorage.removeItem('companyLogo').catch(() => {});
        clearAllTableData()
        clearAsyncStorageExceptMode()
        removeAllLicenseKeys()
        clearLicenseCache()
        // await clockInOut('Clock Out');
        await ReactNativeBlobUtil.fs.unlink(RNFS.CachesDirectoryPath); 
        if (Platform.OS === 'ios'){ await ReactNativeBlobUtil.fs.unlink(RNFS.DocumentDirectoryPath + '/ninepack'); }
        else { await ReactNativeBlobUtil.fs.unlink(RNFS.ExternalDirectoryPath + '/ninepack'); }
        // setPendingClockOut(true);             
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


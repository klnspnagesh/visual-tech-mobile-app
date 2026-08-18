import { create } from 'zustand';
import Strings from '../utils/Strings';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  [Strings.DIVISION_ID]: 0,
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


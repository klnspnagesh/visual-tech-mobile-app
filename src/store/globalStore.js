import { create } from 'zustand';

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

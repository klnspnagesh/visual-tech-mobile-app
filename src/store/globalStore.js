import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  token: null,
  setToken: (token) => set({ token }),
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

import { create } from 'zustand';

const MAX_RECENT_SEARCHES = 5;
const MAX_RECENTLY_OPENED = 5;

// In-memory only (no persist middleware) — recent searches/opened items
// survive leaving and returning to the GlobalSearch screen within the same
// app session, but intentionally reset on a full app restart.
export const useGlobalSearchStore = create((set) => ({
  searchHistory: [],
  addSearchHistory: (term) =>
    set((state) => {
      if (state.searchHistory.some((entry) => entry.str === term)) {
        return state;
      }
      const updated = [...state.searchHistory, { str: term }];
      return { searchHistory: updated.slice(-MAX_RECENT_SEARCHES) };
    }),
  setSearchHistory: (history) => set({ searchHistory: history }),
  clearSearchHistory: () => set({ searchHistory: [] }),

  // Last N result cards (work order / customer / equipment / contact) the
  // user actually opened, most-recently-opened first. Re-opening an item
  // already in the list moves it back to the front instead of duplicating it.
  recentlyOpened: [],
  addRecentlyOpened: (item) =>
    set((state) => {
      const withoutExisting = state.recentlyOpened.filter(
        (entry) => entry._key !== item._key,
      );
      return {
        recentlyOpened: [item, ...withoutExisting].slice(0, MAX_RECENTLY_OPENED),
      };
    }),
  clearRecentlyOpened: () => set({ recentlyOpened: [] }),
}));

export const clearGlobalSearchState = () => {
  useGlobalSearchStore.getState().clearSearchHistory();
  useGlobalSearchStore.getState().clearRecentlyOpened();
};

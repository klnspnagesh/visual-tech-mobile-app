import { create } from 'zustand';

/**
 * Internal (non-AI) manuals per equipment, kept for the session so coming back
 * to EquipmentLibrary doesn't call the manuals API again. Only successful loads
 * are stored, so a failed or offline load retries on the next visit.
 * Cleared on logout.
 */
const useEquipmentManualsStore = create(set => ({
  manualsByKey: {},

  setManuals: (key, entry) =>
    set(state => ({ manualsByKey: { ...state.manualsByKey, [key]: entry } })),

  /**
   * Equipments whose AI manuals search already returned manuals. Those are saved
   * on the server, so the AI search button stays disabled for that equipment.
   */
  aiSearchedByKey: {},

  markAiSearched: key =>
    set(state => ({ aiSearchedByKey: { ...state.aiSearchedByKey, [key]: true } })),

  clearManuals: () => set({ manualsByKey: {}, aiSearchedByKey: {} }),
}));

/**
 * Manufacturer and model are part of the key so editing the equipment's model
 * loads that model's manuals instead of the cached ones.
 */
export const equipmentManualsKey = (equipmentId, manufacturerCode, modelNumber) =>
  `${equipmentId}|${manufacturerCode ?? ''}|${modelNumber ?? ''}`;

export default useEquipmentManualsStore;

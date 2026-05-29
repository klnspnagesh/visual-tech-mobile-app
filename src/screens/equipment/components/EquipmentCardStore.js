import { create } from 'zustand';

const useEquipmentCardStore = create(set => ({
  byId: {},

  setTags: (equipId, tags) =>
    set(state => ({
      byId: {
        ...state.byId,
        [String(equipId)]: { ...state.byId[String(equipId)], tags },
      },
    })),

  setIsInMemoryBoard: (equipId, flag) =>
    set(state => ({
      byId: {
        ...state.byId,
        [String(equipId)]: { ...state.byId[String(equipId)], isInMemoryBoard: flag },
      },
    })),
}));

export default useEquipmentCardStore;

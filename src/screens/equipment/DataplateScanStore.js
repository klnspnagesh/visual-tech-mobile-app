import { create } from 'zustand';

const useDataplateScanStore = create(set => ({
  scanOcrText: null,
  setScanOcrText: scanOcrText => set({ scanOcrText }),
  clearScan: () => set({ scanOcrText: null }),
}));

export default useDataplateScanStore;

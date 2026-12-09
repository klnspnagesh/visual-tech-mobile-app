jest.mock('../src/sqlDatabase/LocalDbComponents/ClearAllData', () => ({
  clearAllTableData: jest.fn(),
  clearAsyncStorageExceptMode: jest.fn(),
}));

jest.mock('../src/screens/login/pinStore', () => ({
  removeAllLicenseKeys: jest.fn(),
  clearLicenseCache: jest.fn(),
}));

jest.mock('../src/services/StatusChangeService', () => ({
  clockInOut: jest.fn(),
}));

jest.mock('react-native-blob-util', () => ({
  fs: { unlink: jest.fn(() => Promise.resolve()) },
}));

jest.mock('react-native-fs', () => ({
  CachesDirectoryPath: '/caches',
  DocumentDirectoryPath: '/documents',
  ExternalDirectoryPath: '/external',
  // logout removes the cached company logo
  unlink: jest.fn(() => Promise.resolve()),
}));

jest.mock('../src/screens/workorder/Store/WorkOrderListStore', () => ({
  useWorkOrderListStore: { getState: () => ({ resetAllWorkOrdersFromStore: jest.fn() }) },
}));

jest.mock('../src/screens/estimate/store/useEstimateStore', () => ({
  __esModule: true,
  default: { getState: () => ({ resetEstimates: jest.fn() }) },
}));

jest.mock('../src/screens/estimate/store/useProposalStore', () => ({
  __esModule: true,
  default: { getState: () => ({ resetProposals: jest.fn() }) },
}));

jest.mock('../src/screens/estimate/store/useEstimateCartStore', () => ({
  __esModule: true,
  default: { getState: () => ({ resetEstimateCarts: jest.fn() }) },
}));

jest.mock('../src/screens/equipment/library/EquipmentManualsStore', () => ({
  __esModule: true,
  default: { getState: () => ({ clearManuals: jest.fn() }) },
}));

jest.mock('../src/store/WoSignatureStore', () => ({
  useWoSignatureStore: { getState: () => ({ resetWoSignatures: jest.fn() }) },
}));

jest.mock('../src/store/themeColorStore', () => ({
  clearThemeColors: jest.fn(),
}));

jest.mock('../src/store/TimesheetClockInStore', () => ({
  setPendingClockOut: jest.fn(),
}));

const {
  useSubscribedPackagesStore,
  useGlobalSessionStore,
  mmkvStorage,
} = require('../src/store/globalStore');

const PACKAGES = { hasVisualTechParts: true, hasVisualTechLabor: true, hasAI: false };

const packages = () => useSubscribedPackagesStore.getState().subscribedPackages;

describe('useSubscribedPackagesStore', () => {
  beforeEach(() => {
    useSubscribedPackagesStore.getState().clearSubscribedPackages();
  });

  it('starts empty', () => {
    expect(packages()).toEqual({});
  });

  it('stores the packageAccess object as given', () => {
    useSubscribedPackagesStore.getState().setSubscribedPackages(PACKAGES);
    expect(packages()).toEqual(PACKAGES);
  });

  it('replaces the previous packages when a sponsor drops one', () => {
    useSubscribedPackagesStore.getState().setSubscribedPackages(PACKAGES);
    useSubscribedPackagesStore
      .getState()
      .setSubscribedPackages({ ...PACKAGES, hasVisualTechParts: false });
    expect(packages().hasVisualTechParts).toBe(false);
  });

  it.each([null, undefined, 'error', 0])(
    'stores {} for a non-object payload (%p) instead of keeping stale packages',
    payload => {
      useSubscribedPackagesStore.getState().setSubscribedPackages(PACKAGES);
      useSubscribedPackagesStore.getState().setSubscribedPackages(payload);
      expect(packages()).toEqual({});
    },
  );

  it('clearSubscribedPackages empties the store', () => {
    useSubscribedPackagesStore.getState().setSubscribedPackages(PACKAGES);
    useSubscribedPackagesStore.getState().clearSubscribedPackages();
    expect(packages()).toEqual({});
  });

  it('persists to MMKV so a reload keeps the packages', () => {
    useSubscribedPackagesStore.getState().setSubscribedPackages(PACKAGES);
    const stored = JSON.parse(mmkvStorage.getItem('subscribed-packages-storage'));
    expect(stored.state).toEqual({ subscribedPackages: PACKAGES });
  });

  it('only persists subscribedPackages', () => {
    const { partialize } = useSubscribedPackagesStore.persist.getOptions();
    expect(Object.keys(partialize(useSubscribedPackagesStore.getState()))).toEqual([
      'subscribedPackages',
    ]);
  });

  it('logout clears the packages', async () => {
    useSubscribedPackagesStore.getState().setSubscribedPackages(PACKAGES);
    await useGlobalSessionStore.getState().logout('test');
    expect(packages()).toEqual({});
  });
});

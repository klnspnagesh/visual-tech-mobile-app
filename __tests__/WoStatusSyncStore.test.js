import {
  apiErrorMessage,
  clearWoStatusSync,
  setWoStatusSync,
  SYNCED_VISIBLE_MS,
  useWoStatusSyncStore,
  WO_STATUS_SYNC,
  woSyncKey,
} from '../src/store/WoStatusSyncStore';

// The work order status sync icon's state: yellow (sending / queued), green (the ERP accepted it),
// red (the ERP refused it, with its own text).
describe('WoStatusSyncStore', () => {
  afterEach(() => useWoStatusSyncStore.getState().clear());

  const stateOf = id => useWoStatusSyncStore.getState().byWorkOrder[woSyncKey(id)];

  it('keeps one entry per work order whatever form the id comes in', () => {
    setWoStatusSync(56395, WO_STATUS_SYNC.PENDING);
    setWoStatusSync('56395.0', WO_STATUS_SYNC.SYNCED);
    expect(Object.keys(useWoStatusSyncStore.getState().byWorkOrder)).toEqual(['56395']);
    expect(stateOf('56395').state).toBe('synced');
  });

  it('red keeps the ERP text', () => {
    setWoStatusSync(56395, WO_STATUS_SYNC.ERROR, 'Open schedule record exists. Change to COMPLETE not allowed.');
    expect(stateOf(56395)).toMatchObject({ state: 'error', message: 'Open schedule record exists. Change to COMPLETE not allowed.' });
  });

  describe('how long each icon stays', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('green goes away after SYNCED_VISIBLE_MS', () => {
      setWoStatusSync(56395, WO_STATUS_SYNC.SYNCED);
      jest.advanceTimersByTime(SYNCED_VISIBLE_MS - 1);
      expect(stateOf(56395).state).toBe('synced');
      jest.advanceTimersByTime(1);
      expect(stateOf(56395)).toBeUndefined();
    });

    it('red stays until a later change replaces it', () => {
      setWoStatusSync(56395, WO_STATUS_SYNC.ERROR, 'Open schedule record exists. Change to NOTE not allowed.');
      jest.advanceTimersByTime(SYNCED_VISIBLE_MS * 10);
      expect(stateOf(56395).state).toBe('error');

      setWoStatusSync(56395, WO_STATUS_SYNC.PENDING);
      setWoStatusSync(56395, WO_STATUS_SYNC.SYNCED);
      jest.advanceTimersByTime(SYNCED_VISIBLE_MS);
      expect(stateOf(56395)).toBeUndefined();
    });

    it("a green's timer does not remove a red that replaced it", () => {
      setWoStatusSync(56395, WO_STATUS_SYNC.SYNCED);
      jest.advanceTimersByTime(SYNCED_VISIBLE_MS / 2);
      setWoStatusSync(56395, WO_STATUS_SYNC.ERROR, 'refused');
      jest.advanceTimersByTime(SYNCED_VISIBLE_MS);
      expect(stateOf(56395).state).toBe('error');
    });

    it('a second green restarts the countdown', () => {
      setWoStatusSync(56395, WO_STATUS_SYNC.SYNCED);
      jest.advanceTimersByTime(SYNCED_VISIBLE_MS - 1000);
      setWoStatusSync(56395, WO_STATUS_SYNC.SYNCED);
      jest.advanceTimersByTime(2000);
      expect(stateOf(56395).state).toBe('synced');
    });
  });

  it('persists only red entries', () => {
    setWoStatusSync(1, WO_STATUS_SYNC.ERROR, 'refused');
    setWoStatusSync(2, WO_STATUS_SYNC.SYNCED);
    setWoStatusSync(3, WO_STATUS_SYNC.PENDING);
    const { partialize } = useWoStatusSyncStore.persist.getOptions();
    expect(Object.keys(partialize(useWoStatusSyncStore.getState()).byWorkOrder)).toEqual(['1']);
  });

  it('clearWoStatusSync (logout / environment switch) drops every icon', () => {
    setWoStatusSync(1, WO_STATUS_SYNC.ERROR, 'refused');
    setWoStatusSync(2, WO_STATUS_SYNC.SYNCED);
    clearWoStatusSync();
    expect(useWoStatusSyncStore.getState().byWorkOrder).toEqual({});
  });

  it('ignores a missing work order id', () => {
    setWoStatusSync(undefined, WO_STATUS_SYNC.ERROR, 'x');
    setWoStatusSync('', WO_STATUS_SYNC.ERROR, 'x');
    expect(useWoStatusSyncStore.getState().byWorkOrder).toEqual({});
  });

  it('reads the API text from a failed call (HTTP 400 { success:false, message })', () => {
    expect(apiErrorMessage({ response: { status: 400, data: { success: false, message: 'Work order 467338 is closed.' } } }))
      .toBe('Work order 467338 is closed.');
    expect(apiErrorMessage(new Error('Network Error'))).toBe('');
  });
});

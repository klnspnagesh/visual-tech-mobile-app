import {
  apiErrorMessage,
  setWoStatusSync,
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
    expect(stateOf(56395)).toEqual({ state: 'error', message: 'Open schedule record exists. Change to COMPLETE not allowed.' });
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

/**
 * useUserProfileImage feeds the app header and drawer avatar with the photo set
 * in Profile > Details. These pin:
 *  - no image anywhere -> null (callers show initials);
 *  - the server image is used, and looked up once per user;
 *  - an unreachable server isn't remembered as "no image";
 *  - a re-signed URL for the same file keeps the loaded URL (no reload);
 *  - a different user never sees the previous user's photo.
 */

const mockState = {Sponsor: '167', user_id: '1526'};
const mockListeners = new Set();
jest.mock('../src/store/globalStore', () => {
  const store = selector => selector(mockState);
  store.getState = () => mockState;
  return {useLoginDetailsStore: store};
});
jest.mock('../src/services/UserService', () => ({
  USER_IMAGE_PREFIX: 'user_image_',
  getLocalUserAttachmentAsync: jest.fn(),
  getUserSetupAsync: jest.fn(),
}));
jest.mock('../src/services/AvatarAttachmentService', () => ({
  avatarUri: row => (row?.local_file_path ? `file://${row.local_file_path}` : null),
}));

// React, the renderer and the event bus come from the same isolated registry
// as the hook (it keeps module-level state, so each test loads it fresh).
let React;
let ReactTestRenderer;
let act;
let EventRegister;

const flush = () => act(async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
});

const IMG = 'https://blob/attachments/user_image_1526_1.jpeg';

let hookModule;
let userService;
const load = () => {
  jest.isolateModules(() => {
    React = require('react');
    ReactTestRenderer = require('react-test-renderer');
    act = ReactTestRenderer.act;
    EventRegister = require('react-native-event-listeners').EventRegister;
    hookModule = require('../src/Hooks/useUserProfileImage');
    userService = require('../src/services/UserService');
  });
};

const mountProbe = () => {
  const seen = [];
  const Probe = () => {
    seen.push(hookModule.useUserProfileImage());
    return null;
  };
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(React.createElement(Probe));
  });
  return {tree, seen, latest: () => seen[seen.length - 1]};
};

describe('useUserProfileImage', () => {
  beforeEach(() => {
    mockState.Sponsor = '167';
    mockState.user_id = '1526';
    mockListeners.clear();
    load();
    userService.getLocalUserAttachmentAsync.mockResolvedValue(null);
  });

  it('returns null when the user has no image (callers show initials)', async () => {
    userService.getUserSetupAsync.mockResolvedValue({user_id: 1526, user_image: null});
    const probe = mountProbe();
    await flush();
    expect(probe.latest()).toBeNull();
    act(() => probe.tree.unmount());
  });

  it('uses the server image and looks it up once per user', async () => {
    userService.getUserSetupAsync.mockResolvedValue({user_image: {attachmentsas: `${IMG}?sig=a`}});
    const first = mountProbe();
    const second = mountProbe();
    await flush();
    expect(first.latest()).toBe(`${IMG}?sig=a`);
    expect(second.latest()).toBe(`${IMG}?sig=a`);
    const third = mountProbe();
    await flush();
    expect(third.latest()).toBe(`${IMG}?sig=a`);
    expect(userService.getUserSetupAsync).toHaveBeenCalledTimes(1);
    act(() => [first, second, third].forEach(p => p.tree.unmount()));
  });

  it('prefers a pending offline save over the server', async () => {
    userService.getLocalUserAttachmentAsync.mockResolvedValue({local_file_path: '/data/user_image_1526_2.jpg'});
    const probe = mountProbe();
    await flush();
    expect(probe.latest()).toBe('file:///data/user_image_1526_2.jpg');
    expect(userService.getUserSetupAsync).not.toHaveBeenCalled();
    act(() => probe.tree.unmount());
  });

  it('asks again on the next mount when the server could not be reached', async () => {
    userService.getUserSetupAsync.mockRejectedValueOnce(new Error('Network request failed'));
    const offline = mountProbe();
    await flush();
    expect(offline.latest()).toBeNull();
    act(() => offline.tree.unmount());

    userService.getUserSetupAsync.mockResolvedValue({user_image: {attachmentsas: `${IMG}?sig=a`}});
    const online = mountProbe();
    await flush();
    expect(online.latest()).toBe(`${IMG}?sig=a`);
    act(() => online.tree.unmount());
  });

  it('keeps the loaded URL when the profile screen re-signs the same file', async () => {
    userService.getUserSetupAsync.mockResolvedValue({user_image: {attachmentsas: `${IMG}?sig=a`}});
    const probe = mountProbe();
    await flush();
    const renders = probe.seen.length;
    act(() => EventRegister.emit(hookModule.USER_IMAGE_CHANGED, `${IMG}?sig=b`));
    expect(probe.latest()).toBe(`${IMG}?sig=a`);
    expect(probe.seen.length).toBe(renders);

    const NEW_IMG = 'https://blob/attachments/user_image_1526_9.jpeg?sig=c';
    act(() => EventRegister.emit(hookModule.USER_IMAGE_CHANGED, NEW_IMG));
    expect(probe.latest()).toBe(NEW_IMG);

    act(() => EventRegister.emit(hookModule.USER_IMAGE_CHANGED, ''));
    expect(probe.latest()).toBeNull();
    act(() => probe.tree.unmount());
  });

  it("never shows the previous user's photo after switching user", async () => {
    userService.getUserSetupAsync.mockResolvedValueOnce({user_image: {attachmentsas: `${IMG}?sig=a`}});
    const first = mountProbe();
    await flush();
    expect(first.latest()).toBe(`${IMG}?sig=a`);
    act(() => first.tree.unmount());

    mockState.user_id = '2000';
    userService.getUserSetupAsync.mockResolvedValueOnce({user_image: null});
    const second = mountProbe();
    expect(second.latest()).toBeNull();
    await flush();
    expect(second.latest()).toBeNull();
    act(() => second.tree.unmount());
  });
});

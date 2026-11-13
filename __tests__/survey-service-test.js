/**
 * SurveyService: the /api/Survey calls and how their outcomes are reported
 * (envelope, refused, offline, unsynced work order).
 */
jest.mock('../src/services/ApiClient', () => ({
  middlewareApi: { get: jest.fn(), post: jest.fn() },
}));
jest.mock('../src/store/globalStore', () => ({ getToken: jest.fn() }));

import { middlewareApi } from '../src/services/ApiClient';
import { getToken } from '../src/store/globalStore';
import {
  getKioskSurveys,
  getPublicSurvey,
  submitSurveyResponse,
  tokenConnectionType,
} from '../src/services/SurveyService';

// A token whose payload carries ConnectionType (signature not checked client-side).
const tokenWith = claims => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;

beforeEach(() => {
  middlewareApi.get.mockReset();
  middlewareApi.post.mockReset();
  getToken.mockReturnValue(tokenWith({ ConnectionType: 'Dev', sponsor: '167' }));
});

it('reads ConnectionType from the token, undefined when it cannot', () => {
  expect(tokenConnectionType(tokenWith({ ConnectionType: 'QA' }))).toBe('QA');
  expect(tokenConnectionType('not-a-jwt')).toBeUndefined();
  expect(tokenConnectionType(null)).toBeUndefined();
  expect(tokenConnectionType(tokenWith({ sponsor: '1' }))).toBeUndefined();
});

it('leaves connectionType out when the token has none', async () => {
  getToken.mockReturnValue(null);
  middlewareApi.get.mockResolvedValue({ data: { success: true, data: {} } });
  await getPublicSurvey('x1');
  expect(middlewareApi.get).toHaveBeenCalledWith('/Survey/GetPublicSurvey?code=x1');
});

it('calls the contract endpoints with the link code encoded and the connection type', async () => {
  middlewareApi.get.mockResolvedValue({ data: { success: true, data: [] } });
  middlewareApi.post.mockResolvedValue({ data: { success: true, data: { status: 'complete' } } });

  await getKioskSurveys();
  await getPublicSurvey('a b/c');
  const result = await submitSurveyResponse('a b/c', { completed: true });

  expect(middlewareApi.get).toHaveBeenNthCalledWith(1, '/Survey/GetKioskSurveys');
  expect(middlewareApi.get).toHaveBeenNthCalledWith(2, '/Survey/GetPublicSurvey?code=a%20b%2Fc&connectionType=Dev');
  expect(middlewareApi.post).toHaveBeenCalledWith('/Survey/SubmitSurveyResponse?code=a%20b%2Fc&connectionType=Dev', {
    completed: true,
  });
  expect(result).toEqual({
    ok: true,
    data: { status: 'complete' },
    message: null,
    offline: false,
    notSynced: false,
    packageRequired: false,
  });
});

it('reports a success:false envelope with its message, also from an HTTP error body', async () => {
  middlewareApi.get.mockResolvedValueOnce({ data: { success: false, message: 'This survey is closed.' } });
  expect(await getPublicSurvey('x')).toMatchObject({ ok: false, message: 'This survey is closed.', offline: false });

  middlewareApi.post.mockRejectedValueOnce({
    response: { status: 400, data: { success: false, message: 'Incorrect password.' } },
  });
  expect(await submitSurveyResponse('x', {})).toMatchObject({ ok: false, message: 'Incorrect password.' });
});

it('flags the missing Visual Tech Survey package', async () => {
  middlewareApi.get.mockResolvedValueOnce({
    data: {
      success: false,
      message: 'Your account does not include Visual Tech Survey.',
      package_required: true,
    },
  });
  expect(await getKioskSurveys()).toMatchObject({
    ok: false,
    packageRequired: true,
    message: 'Your account does not include Visual Tech Survey.',
  });
  middlewareApi.get.mockResolvedValueOnce({ data: { success: false, message: 'Other' } });
  expect((await getKioskSurveys()).packageRequired).toBe(false);
});

it('reports a request that never reached a server as offline', async () => {
  middlewareApi.post.mockRejectedValueOnce(new Error('Network Error'));
  expect(await submitSurveyResponse('x', {})).toMatchObject({ ok: false, offline: true });
});

it('reports an unsynced (local) work order separately from offline', async () => {
  const err = new Error('Parent not synced yet');
  err.code = 'PARENT_NOT_SYNCED';
  middlewareApi.post.mockRejectedValueOnce(err);
  expect(await submitSurveyResponse('x', {})).toMatchObject({ ok: false, offline: false, notSynced: true });
});

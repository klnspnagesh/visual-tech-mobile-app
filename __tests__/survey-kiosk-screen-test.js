/**
 * Customer survey kiosk screens with the /api/Survey middleware mocked:
 * the allowed path (answer, skip logic, submit, thank-you, hand back) and the
 * refused paths (closed survey, wrong password, server success:false, offline,
 * permission denied).
 */
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import NetInfo from '@react-native-community/netinfo';

jest.mock('../src/services/SurveyService', () => ({
  getKioskSurveys: jest.fn(),
  getPublicSurvey: jest.fn(),
  submitSurveyResponse: jest.fn(),
}));
jest.mock('../src/utils/rolePermissions', () => ({
  useRolePermission: jest.fn(() => true),
  useRolePermissionsReady: jest.fn(() => true),
  getRolePermission: jest.fn(() => true),
}));
jest.mock('../src/components/signature/CustomerSignatureModal', () => () => null);
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('../src/screens/AppContextLogin/LoginAppContext', () => ({
  UseAppContext: jest.fn(),
}));

const SurveyService = require('../src/services/SurveyService');
const rolePermissions = require('../src/utils/rolePermissions');
const { UseAppContext } = require('../src/screens/AppContextLogin/LoginAppContext');
const CustomerSurveyMenuItem =
  require('../src/screens/survey/components/CustomerSurveyMenuItem').default;
const { work_order_test_ids } = require('../src/utils/AutomationTestId');
const CustomerSurveyKioskScreen = require('../src/screens/survey/CustomerSurveyKioskScreen').default;
const CustomerSurveyListScreen = require('../src/screens/survey/CustomerSurveyListScreen').default;
const { survey_kiosk_test_ids: ids } = require('../src/utils/AutomationTestId');
const { SURVEY_KIOSK: S } = require('../src/screens/survey/surveyKioskStrings');
const { CUSTOMER_SURVEY_KIOSK } = require('../src/utils/constants');

const ok = data => ({ ok: true, data, message: null, offline: false, notSynced: false });
const refused = message => ({ ok: false, data: null, message, offline: false, notSynced: false });

const SURVEY = {
  code: 'KIOSK1',
  name: 'After your visit',
  description: 'Two minutes, promise.',
  questions: JSON.stringify([
    {
      question_id: 'q1',
      type: 'multiple_choice',
      title: 'Was the technician on time?',
      require: true,
      choices: [{ text: 'Yes' }, { text: 'No' }, { text: 'N/A' }],
      logic: [
        { when: 'No', action: 'skip_to', target: 'q3' },
        { when: 'N/A', action: 'disqualify' },
      ],
    },
    { question_id: 'q2', type: 'star_rating', title: 'Rate the visit', require: true, scale: 5 },
    { question_id: 'q3', type: 'comment_box', title: 'Anything else?' },
  ]),
  settings: JSON.stringify({ disqualification_page: { title: 'Thanks anyway', message: 'Not a fit.' } }),
  requires_password: false,
  thank_you_page: JSON.stringify({ title: 'Thank you!', message: 'See you next time.' }),
};

const PARAMS = { code: 'KIOSK1', workOrderId: 4512, customerId: 881, customerName: 'Jane Doe' };

const makeNavigation = () => ({
  goBack: jest.fn(),
  replace: jest.fn(),
  setOptions: jest.fn(),
});

let tree;
const flush = () => act(async () => {});

const render = async (Screen, navigation, params = PARAMS) => {
  await act(async () => {
    tree = renderer.create(<Screen navigation={navigation} route={{ params }} />);
  });
  await flush();
  return tree;
};

// The pressable/input (the composite carrying the handler) with this testID.
const find = id =>
  tree.root.findAll(n => n.props.testID === id && (n.props.onPress || n.props.onChangeText))[0];
const exists = id => tree.root.findAll(n => n.props.testID === id).length > 0;
const textOf = id => {
  const node = tree.root.findAll(n => n.props.testID === id)[0];
  const parts = [];
  const walk = n => (typeof n === 'string' ? parts.push(n) : (n.children || []).forEach(walk));
  walk(node);
  return parts.join('');
};
const press = async id => {
  const node = find(id);
  if (!node) throw new Error(`No pressable with testID ${id}`);
  await act(async () => {
    node.props.onPress();
  });
  await flush();
};
const type = async (id, text) => {
  await act(async () => {
    find(id).props.onChangeText(text);
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  NetInfo.fetch.mockResolvedValue({ isConnected: true, isInternetReachable: true });
  rolePermissions.useRolePermission.mockReturnValue(true);
  rolePermissions.useRolePermissionsReady.mockReturnValue(true);
  UseAppContext.mockReturnValue({ subscribedPackages: { hasSurvey: true } });
});

afterEach(() => {
  act(() => tree?.unmount());
  tree = null;
});

describe('CustomerSurveyKioskScreen - allowed path', () => {
  it('pages through, validates required answers, submits and hands back', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    SurveyService.submitSurveyResponse.mockResolvedValue(
      ok({ response_id: 10, status: 'complete', thank_you_page: null }),
    );
    const navigation = makeNavigation();
    await render(CustomerSurveyKioskScreen, navigation);

    expect(SurveyService.getPublicSurvey).toHaveBeenCalledWith('KIOSK1');
    expect(textOf(ids.title)).toBe('After your visit');
    expect(textOf(ids.progress)).toContain('Page 1 of 3');
    // The customer cannot swipe back out of the survey.
    expect(navigation.setOptions).toHaveBeenCalledWith({ gestureEnabled: false });

    // Required: Next without an answer shows the message and stays.
    await press(ids.next);
    expect(exists(ids.required_message(0))).toBe(true);
    expect(textOf(ids.progress)).toContain('Page 1 of 3');

    await press(ids.choice(0, 0)); // Yes
    await press(ids.next);
    expect(textOf(ids.progress)).toContain('Page 2 of 3');

    await press(ids.star(1, 4));
    await press(ids.next);
    expect(textOf(ids.progress)).toContain('Page 3 of 3');
    await type(ids.text_input(2), 'Great work');
    await press(ids.submit);

    expect(SurveyService.submitSurveyResponse).toHaveBeenCalledTimes(1);
    const [code, body] = SurveyService.submitSurveyResponse.mock.calls[0];
    expect(code).toBe('KIOSK1');
    expect(body).toMatchObject({
      answers: [
        { question_id: 'q1', value: 'Yes' },
        { question_id: 'q2', value: 4 },
        { question_id: 'q3', value: 'Great work' },
      ],
      completed: true,
      customer_id: 881,
      work_order_id: 4512,
      source: 'mobile_kiosk',
      name: 'Jane Doe',
    });
    expect(body.device_info).toEqual(
      expect.objectContaining({ device_type: expect.any(String), os: expect.any(String) }),
    );
    expect(body.device_info).toHaveProperty('timezone');
    expect(body.device_info).toHaveProperty('screen');
    expect(body).not.toHaveProperty('resume_token');

    // The response had no page, so the survey's own thank-you page shows.
    expect(exists(ids.done)).toBe(true);
    expect(textOf(ids.done_title)).toBe('Thank you!');
    expect(textOf(ids.done_message)).toBe('See you next time.');
    await press(ids.hand_back);
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('applies skip logic live: skipped questions disappear and are not required', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    SurveyService.submitSurveyResponse.mockResolvedValue(ok({ status: 'complete' }));
    await render(CustomerSurveyKioskScreen, makeNavigation());

    await press(ids.choice(0, 1)); // No -> skip to q3
    expect(textOf(ids.progress)).toContain('Page 1 of 2');
    await press(ids.next);
    expect(exists(ids.question(2))).toBe(true);
    expect(exists(ids.question(1))).toBe(false);
    await press(ids.submit);

    const body = SurveyService.submitSurveyResponse.mock.calls[0][1];
    expect(body.answers).toEqual([{ question_id: 'q1', value: 'No' }]);
    expect(exists(ids.done)).toBe(true);
  });

  it('disqualify finishes at once and shows the disqualification page', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    SurveyService.submitSurveyResponse.mockResolvedValue(
      ok({ status: 'disqualified', disqualification_page: null }),
    );
    await render(CustomerSurveyKioskScreen, makeNavigation());

    await press(ids.choice(0, 2)); // N/A -> disqualify
    expect(exists(ids.next)).toBe(false);
    expect(textOf(ids.submit)).toBe(S.FINISH);
    await press(ids.submit);
    expect(textOf(ids.done_title)).toBe('Thanks anyway');
    expect(textOf(ids.done_message)).toBe('Not a fit.');
  });
});

describe('CustomerSurveyKioskScreen - refused paths', () => {
  it('shows the server message for a closed survey and lets the tech take the device back', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(refused('This survey is closed.'));
    const navigation = makeNavigation();
    await render(CustomerSurveyKioskScreen, navigation);

    expect(textOf(ids.load_error)).toBe('This survey is closed.');
    expect(exists(ids.next)).toBe(false);
    await press(ids.hand_back);
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('asks for the password, shows a wrong-password refusal and keeps the answers', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(
      ok({ ...SURVEY, requires_password: true, questions: JSON.stringify([JSON.parse(SURVEY.questions)[2]]) }),
    );
    SurveyService.submitSurveyResponse
      .mockResolvedValueOnce(refused('Incorrect password.'))
      .mockResolvedValueOnce(ok({ status: 'complete' }));
    await render(CustomerSurveyKioskScreen, makeNavigation());

    await type(ids.text_input(0), 'Fine');
    await press(ids.submit);
    // No password: refused on the device, nothing sent.
    expect(SurveyService.submitSurveyResponse).not.toHaveBeenCalled();
    expect(tree.root.findAll(n => n.props.children === S.PASSWORD_REQUIRED).length).toBeGreaterThan(0);

    await type(ids.password_input, 'wrong');
    await press(ids.submit);
    expect(textOf(ids.submit_error)).toBe('Incorrect password.');
    expect(exists(ids.done)).toBe(false);
    expect(find(ids.text_input(0)).props.value).toBe('Fine');

    await type(ids.password_input, 'right');
    await press(ids.submit);
    expect(SurveyService.submitSurveyResponse.mock.calls[1][1].password).toBe('right');
    expect(exists(ids.done)).toBe(true);
  });

  it('shows a success:false message from the server and stays on the survey', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    SurveyService.submitSurveyResponse.mockResolvedValue(refused('You already took this survey.'));
    await render(CustomerSurveyKioskScreen, makeNavigation());

    await press(ids.choice(0, 1));
    await press(ids.next);
    await press(ids.submit);
    expect(textOf(ids.submit_error)).toBe('You already took this survey.');
    expect(exists(ids.done)).toBe(false);
  });

  it('falls back to the generic message when the server gives none', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    SurveyService.submitSurveyResponse.mockResolvedValue(refused(null));
    await render(CustomerSurveyKioskScreen, makeNavigation());

    await press(ids.choice(0, 1));
    await press(ids.next);
    await press(ids.submit);
    expect(textOf(ids.submit_error)).toBe(S.SUBMIT_FAILED);
  });

  it('offline: tells the tech, sends nothing, keeps the answers, and retries', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    SurveyService.submitSurveyResponse.mockResolvedValue(ok({ status: 'complete' }));
    NetInfo.fetch.mockResolvedValueOnce({ isConnected: false, isInternetReachable: false });
    await render(CustomerSurveyKioskScreen, makeNavigation());

    await press(ids.choice(0, 1));
    await press(ids.next);
    await type(ids.text_input(2), 'Kept while offline');
    await press(ids.submit);
    expect(textOf(ids.offline_banner)).toContain('No internet connection');
    expect(SurveyService.submitSurveyResponse).not.toHaveBeenCalled();
    expect(find(ids.text_input(2)).props.value).toBe('Kept while offline');

    await press(ids.retry_submit);
    expect(SurveyService.submitSurveyResponse).toHaveBeenCalledTimes(1);
    expect(SurveyService.submitSurveyResponse.mock.calls[0][1].answers).toContainEqual({
      question_id: 'q3',
      value: 'Kept while offline',
    });
    expect(exists(ids.done)).toBe(true);
  });

  it('a request that never reached the server is reported as offline too', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    SurveyService.submitSurveyResponse.mockResolvedValue({ ok: false, offline: true, data: null });
    await render(CustomerSurveyKioskScreen, makeNavigation());

    await press(ids.choice(0, 1));
    await press(ids.next);
    await press(ids.submit);
    expect(exists(ids.offline_banner)).toBe(true);
  });

  it('closing mid-survey asks for confirmation first', async () => {
    SurveyService.getPublicSurvey.mockResolvedValue(ok(SURVEY));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const navigation = makeNavigation();
    await render(CustomerSurveyKioskScreen, navigation);

    await press(ids.close);
    expect(alert).toHaveBeenCalledWith(S.LEAVE_TITLE, S.LEAVE_TEXT, expect.any(Array));
    expect(navigation.goBack).not.toHaveBeenCalled();
    alert.mock.calls[0][2].find(b => b.text === S.LEAVE).onPress();
    expect(navigation.goBack).toHaveBeenCalled();
    alert.mockRestore();
  });
});

describe('CustomerSurveyListScreen', () => {
  const LIST_PARAMS = { workOrderId: 4512, customerId: 881, customerName: 'Jane Doe' };

  it('opens the only kiosk survey straight away', async () => {
    SurveyService.getKioskSurveys.mockResolvedValue(
      ok([{ survey_form_id: 1, name: 'After your visit', code: 'KIOSK1', question_count: 3 }]),
    );
    const navigation = makeNavigation();
    await render(CustomerSurveyListScreen, navigation, LIST_PARAMS);
    expect(navigation.replace).toHaveBeenCalledWith(CUSTOMER_SURVEY_KIOSK, {
      code: 'KIOSK1',
      surveyName: 'After your visit',
      workOrderId: 4512,
      customerId: 881,
      customerName: 'Jane Doe',
    });
  });

  it('lists several surveys and opens the one picked', async () => {
    SurveyService.getKioskSurveys.mockResolvedValue(
      ok([
        { name: 'After your visit', code: 'A', question_count: 3, link_id: 1 },
        { name: 'Install feedback', code: 'B', question_count: 1, link_id: 2, description: 'Short' },
      ]),
    );
    const navigation = makeNavigation();
    await render(CustomerSurveyListScreen, navigation, LIST_PARAMS);
    expect(navigation.replace).not.toHaveBeenCalled();
    expect(textOf(ids.list_item(1))).toContain('Install feedback');
    expect(textOf(ids.list_item(1))).toContain('1 question');
    await press(ids.list_item(1));
    expect(navigation.replace).toHaveBeenCalledWith(CUSTOMER_SURVEY_KIOSK, expect.objectContaining({ code: 'B' }));
  });

  it('shows the empty state when no survey has an open kiosk link', async () => {
    SurveyService.getKioskSurveys.mockResolvedValue(ok([]));
    await render(CustomerSurveyListScreen, makeNavigation(), LIST_PARAMS);
    expect(exists(ids.list_empty)).toBe(true);
  });

  it('shows the server message when the list is refused', async () => {
    SurveyService.getKioskSurveys.mockResolvedValue(refused('Not authorized.'));
    await render(CustomerSurveyListScreen, makeNavigation(), LIST_PARAMS);
    expect(textOf(ids.list_error)).toBe('Not authorized.');
    expect(exists(ids.list_retry)).toBe(true);
  });

  it('denied: without the role permission nothing is loaded', async () => {
    rolePermissions.useRolePermission.mockReturnValue(false);
    const navigation = makeNavigation();
    await render(CustomerSurveyListScreen, navigation, LIST_PARAMS);
    expect(SurveyService.getKioskSurveys).not.toHaveBeenCalled();
    expect(textOf(ids.list_error)).toBe(S.NO_PERMISSION);
    expect(exists(ids.list_retry)).toBe(false);
    await press(ids.list_back_to_work_order);
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('denied: without the Visual Tech Survey package nothing is loaded', async () => {
    UseAppContext.mockReturnValue({ subscribedPackages: { hasSurvey: false } });
    await render(CustomerSurveyListScreen, makeNavigation(), LIST_PARAMS);
    expect(SurveyService.getKioskSurveys).not.toHaveBeenCalled();
    expect(textOf(ids.list_error)).toBe(S.NO_PACKAGE);
  });

  it('package_required refusal: shows the server message and returns to the work order', async () => {
    const message = 'Your account does not include Visual Tech Survey.';
    SurveyService.getKioskSurveys.mockResolvedValue({
      ...refused(message),
      packageRequired: true,
    });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const navigation = makeNavigation();
    await render(CustomerSurveyListScreen, navigation, LIST_PARAMS);

    expect(alert).toHaveBeenCalledWith(S.PACKAGE_TITLE, message, expect.any(Array), {
      cancelable: false,
    });
    expect(textOf(ids.list_error)).toBe(message);
    expect(exists(ids.list_retry)).toBe(false);
    expect(navigation.replace).not.toHaveBeenCalled();
    alert.mock.calls[0][2][0].onPress();
    expect(navigation.goBack).toHaveBeenCalled();
    alert.mockRestore();
  });
});

describe('Work order header "Customer survey" entry point', () => {
  const ENTRY = work_order_test_ids.work_order_header_customer_survey;
  const renderItem = async onPress => {
    await act(async () => {
      tree = renderer.create(<CustomerSurveyMenuItem onPress={onPress} />);
    });
  };

  it('is shown with the Visual Tech Survey package and the permission, and opens the survey', async () => {
    const onPress = jest.fn();
    await renderItem(onPress);
    expect(exists(ENTRY)).toBe(true);
    await press(ENTRY);
    expect(onPress).toHaveBeenCalled();
  });

  it.each([
    ['hasSurvey false', { subscribedPackages: { hasSurvey: false } }],
    ['hasSurvey missing', { subscribedPackages: { hasAI: true } }],
    ['no packages at all', { subscribedPackages: {} }],
    ['no app context', undefined],
  ])('is hidden (not disabled) when %s', async (_label, context) => {
    UseAppContext.mockReturnValue(context);
    await renderItem(jest.fn());
    expect(exists(ENTRY)).toBe(false);
    expect(tree.toJSON()).toBeNull();
  });

  it('is hidden without the role permission even with the package', async () => {
    rolePermissions.useRolePermission.mockReturnValue(false);
    await renderItem(jest.fn());
    expect(exists(ENTRY)).toBe(false);
  });
});

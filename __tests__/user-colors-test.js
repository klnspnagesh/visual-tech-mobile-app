/**
 * User Profile colours (Details tab): the user's own primary / secondary /
 * tertiary, saved to user_setting.setting_data.colors like web's User Profile.
 */
import React from 'react';
import {StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';

jest.mock('react-native-fs', () => ({unlink: jest.fn(() => Promise.resolve())}));
jest.mock('../src/sqlDatabase/LocalDbComponents/DbAttachments', () => ({
  getAttachmentsByReferenceIdAndType: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../src/services/AttachmentServices', () => ({
  uploadMediaToBlob: jest.fn(),
  getFileTimestamp: jest.fn(() => '0'),
}));
jest.mock('../src/services/LocalDeviceStorage', () => ({storeLocalDeviceAttachments: jest.fn()}));
jest.mock('../src/services/Uuid', () => ({generateUuidGlobal: jest.fn(() => Promise.resolve('uuid'))}));
jest.mock('../src/utils/Loader', () => () => null);

const jsonResponse = (body, ok = true) => ({ok, json: () => Promise.resolve(body)});

describe('mergeUserSettingAsync', () => {
  const {mergeUserSettingAsync} = require('../src/services/UserService');
  const payload = {user_id: 7, sponsor_id: '3', setting_data: {colors: {user_primary_color: '#111111'}}};
  const postedBody = () => JSON.parse(global.fetch.mock.calls[1][1].body);

  afterEach(() => {
    delete global.fetch;
  });

  it('keeps every other stored section and replaces only the one saved', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {setting_data: [{schedule: {monday: []}, colors: {user_primary_color: '#999999'}, tables: {a: 1}}]},
        }),
      )
      .mockResolvedValueOnce(jsonResponse({success: true}));

    await mergeUserSettingAsync(payload, 'Unable to save colors');

    expect(global.fetch.mock.calls[1][0]).toMatch(/\/Maintenance\/usersetting\/add$/);
    expect(postedBody().setting_data).toEqual({
      schedule: {monday: []},
      tables: {a: 1},
      colors: {user_primary_color: '#111111'},
    });
  });

  it('starts from nothing when the user has no setting row yet', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse({success: false, reason: 'No setting found'}))
      .mockResolvedValueOnce(jsonResponse({success: true}));

    await mergeUserSettingAsync(payload, 'Unable to save colors');
    expect(postedBody().setting_data).toEqual(payload.setting_data);
  });

  it('refuses to save over a fetch it could not read, so nothing is wiped', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce(jsonResponse({success: false, reason: 'Token expired'}));

    await expect(mergeUserSettingAsync(payload, 'Unable to save colors')).rejects.toThrow('Token expired');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('reports a failed save', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse({success: true, data: {setting_data: {}}}))
      .mockResolvedValueOnce(jsonResponse({success: false}, false));

    await expect(mergeUserSettingAsync(payload, 'Unable to save colors')).rejects.toThrow('Unable to save colors');
  });
});

describe('syncUserThemeColorsAsync', () => {
  const {syncUserThemeColorsAsync} = require('../src/services/UserService');
  const {clearThemeColors, getThemeColors, setThemeColorsFromLogin} = require('../src/store/themeColorStore');
  const {DEFAULT_THEME_PALETTE} = require('../src/theme/themeColors');

  afterEach(() => {
    delete global.fetch;
    clearThemeColors();
  });

  it('applies colours saved from web since login, setting_data as a JSON string included', async () => {
    setThemeColorsFromLogin({user_setting: {setting_data: {colors: {user_secondary_color: '#111111'}}}});
    global.fetch = jest.fn().mockResolvedValueOnce(
      jsonResponse({
        success: true,
        data: {setting_data: JSON.stringify([{colors: {user_secondary_color: '#7ED321'}}])},
      }),
    );

    await syncUserThemeColorsAsync();
    expect(getThemeColors().header).toBe('#7ED321');
  });

  it('clears the user colours when the user has no setting row', async () => {
    setThemeColorsFromLogin({user_setting: {setting_data: {colors: {user_secondary_color: '#111111'}}}});
    global.fetch = jest.fn().mockResolvedValueOnce(jsonResponse({success: false, reason: 'No setting found'}));

    await syncUserThemeColorsAsync();
    expect(getThemeColors().header).toBe(DEFAULT_THEME_PALETTE.header);
  });

  it('keeps the colours as they were when the fetch fails (offline, expired token)', async () => {
    setThemeColorsFromLogin({user_setting: {setting_data: {colors: {user_secondary_color: '#111111'}}}});
    global.fetch = jest.fn().mockRejectedValueOnce(new Error('Network request failed'));
    await syncUserThemeColorsAsync();
    expect(getThemeColors().header).toBe('#111111');

    global.fetch = jest.fn().mockResolvedValueOnce(jsonResponse({success: false, reason: 'Token expired'}));
    await syncUserThemeColorsAsync();
    expect(getThemeColors().header).toBe('#111111');
  });
});

describe('picker colour maths', () => {
  const {hexToRgb, hsvToHex, rgbToHex, rgbToHsv} = require('../src/screens/ProfileUser/components/utils/UserColorPickerModal');

  it('converts hex <-> rgb', () => {
    expect(hexToRgb('#4189cd')).toEqual({r: 65, g: 137, b: 205});
    expect(hexToRgb('nope')).toBeNull();
    expect(rgbToHex({r: 65, g: 137, b: 205})).toBe('#4189CD');
  });

  it('round-trips every preset and the corners through hsv', () => {
    const {THEME_COLOR_PRESETS} = require('../src/theme/themeColors');
    [...THEME_COLOR_PRESETS, '#FF0000', '#00FF00', '#0000FF', '#123456'].forEach(hex =>
      expect(hsvToHex(rgbToHsv(hexToRgb(hex)))).toBe(hex),
    );
  });

  it('maps the panel corners like web: top-left white, bottom black, top-right the pure hue', () => {
    expect(hsvToHex({h: 210, s: 0, v: 1})).toBe('#FFFFFF');
    expect(hsvToHex({h: 210, s: 1, v: 0})).toBe('#000000');
    expect(hsvToHex({h: 120, s: 1, v: 1})).toBe('#00FF00');
  });
});

describe('UserColorsSection', () => {
  const UserColorsSection = require('../src/screens/ProfileUser/components/utils/UserColorsSection').default;
  const {user_profile_test_ids: ids} = require('../src/utils/AutomationTestId');
  const {clearThemeColors, setThemeColorsFromLogin} = require('../src/store/themeColorStore');

  afterEach(() => act(() => clearThemeColors()));

  const render = props => {
    let tree;
    act(() => {
      tree = TestRenderer.create(<UserColorsSection onChange={jest.fn()} {...props} />);
    });
    return tree;
  };
  const byId = (tree, id) => tree.root.findAll(n => n.props.testID === id)[0];
  const press = node => act(() => node.props.onPress());
  const textOf = node => [].concat(node.props.children).join('');

  it('shows each colour on its own swatch with readable text, and Not set for an unset one', () => {
    const tree = render({colors: {color_primary: '#FFFFFF', color_secondary: '#1A1A1A', color_tertiary: ''}});

    const primary = byId(tree, ids.color_card_value('primary'));
    expect(textOf(primary)).toBe('#FFFFFF');
    expect(StyleSheet.flatten(primary.props.style).color).toBe('#000000');
    expect(StyleSheet.flatten(byId(tree, ids.color_card_value('secondary')).props.style).color).toBe('#FFFFFF');
    expect(textOf(byId(tree, ids.color_card_value('tertiary')))).toBe('Not set');
  });

  it('resets to the division / sponsor colours, not the user ones', () => {
    act(() => setThemeColorsFromLogin({color_secondary: '#FFE066', sponsor_color_tertiary: '#000080'}));
    const onChange = jest.fn();
    const tree = render({colors: {color_primary: '#111111'}, onChange});

    press(byId(tree, ids.colors_reset_defaults));
    expect(onChange).toHaveBeenCalledWith({
      color_primary: '#FFFFFF',
      color_secondary: '#FFE066',
      color_tertiary: '#000080',
    });
  });

  it('picks a colour, and refuses one already used by another role', () => {
    const onChange = jest.fn();
    const colors = {color_primary: '#FFFFFF', color_secondary: '#4189CD', color_tertiary: '#1A60A3'};
    const tree = render({colors, onChange});

    press(byId(tree, ids.color_card('tertiary')));
    press(byId(tree, ids.color_picker_preset('#4189CD')));
    press(byId(tree, ids.color_picker_save));
    expect(byId(tree, ids.color_picker_error)).toBeDefined();
    expect(onChange).not.toHaveBeenCalled();

    press(byId(tree, ids.color_picker_preset('#D0021B')));
    press(byId(tree, ids.color_picker_save));
    expect(onChange).toHaveBeenCalledWith({...colors, color_tertiary: '#D0021B'});
  });

  it('takes a typed hex with or without the #', () => {
    const onChange = jest.fn();
    const tree = render({colors: {}, onChange});

    press(byId(tree, ids.color_card('primary')));
    const input = tree.root.findAll(n => n.props.testID === ids.color_picker_hex_input && n.props.onChangeText)[0];
    act(() => input.props.onChangeText('c0ffee'));
    press(byId(tree, ids.color_picker_save));
    expect(onChange).toHaveBeenCalledWith({color_primary: '#C0FFEE', color_secondary: '', color_tertiary: ''});
  });

  it('keeps Hex and R/G/B in step, and saves a colour typed as R, G, B', () => {
    const onChange = jest.fn();
    const tree = render({colors: {color_secondary: '#4A90E2'}, onChange});
    const input = id => tree.root.findAll(n => n.props.testID === id && n.props.onChangeText)[0];

    press(byId(tree, ids.color_card('secondary')));
    // Opens on the current colour, hex without the # like web.
    expect(input(ids.color_picker_hex_input).props.value).toBe('4A90E2');
    expect(input(ids.color_picker_channel_input('g')).props.value).toBe('144');

    act(() => input(ids.color_picker_channel_input('r')).props.onChangeText('16'));
    act(() => input(ids.color_picker_channel_input('g')).props.onChangeText('3x2')); // digits only
    act(() => input(ids.color_picker_channel_input('b')).props.onChangeText('64'));
    expect(input(ids.color_picker_hex_input).props.value).toBe('102040');

    // Out of range: the hex keeps the last valid colour.
    act(() => input(ids.color_picker_channel_input('b')).props.onChangeText('300'));
    expect(input(ids.color_picker_hex_input).props.value).toBe('102040');

    // A preset fills every field.
    press(byId(tree, ids.color_picker_preset('#F5A623')));
    expect(input(ids.color_picker_channel_input('r')).props.value).toBe('245');

    press(byId(tree, ids.color_picker_save));
    expect(onChange).toHaveBeenCalledWith({color_primary: '', color_secondary: '#F5A623', color_tertiary: ''});
  });

  it('disables Save while the hex is not a colour', () => {
    const tree = render({colors: {}});
    press(byId(tree, ids.color_card('primary')));
    const hex = tree.root.findAll(n => n.props.testID === ids.color_picker_hex_input && n.props.onChangeText)[0];
    act(() => hex.props.onChangeText('12'));
    const save = tree.root.findAll(n => n.props.testID === ids.color_picker_save && n.props.disabled !== undefined)[0];
    expect(save.props.disabled).toBe(true);
  });
});

import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import DynamicButton from '../../../../components/DynamicButton';
import DynamicButtonGroup from '../../../../components/molecules/DynamicButtonGroup';
import Colors from '../../../../utils/Colors';
import { theme, SurfaceTintReset, useThemeColors } from '../../../../theme';
import { THEME_COLOR_PRESETS, validThemeColor } from '../../../../theme/themeColors';
import { user_profile_test_ids } from '../../../../utils/AutomationTestId';

const PANEL_HEIGHT = 150;
const HUE_HEIGHT = 12;
const PANEL_THUMB = 14;
const HUE_THUMB_WIDTH = 6;
const PREVIEW_SIZE = 28;
const PRESET_SIZE = 28;
const DUPLICATE_MESSAGE = 'Please select a different color';
const CHANNELS = ['r', 'g', 'b'];
// The hue bar's rainbow: red -> yellow -> green -> cyan -> blue -> magenta -> red.
const HUE_STOPS = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];

// ---- Colour maths: hex <-> rgb <-> hsv (h 0-360, s and v 0-1) ----

const clamp01 = n => Math.min(1, Math.max(0, n));

export const hexToRgb = hex => {
  const value = validThemeColor(hex);
  if (!value) return null;
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
};

export const rgbToHex = ({ r, g, b }) =>
  `#${[r, g, b].map(c => Math.round(c).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export const rgbToHsv = ({ r, g, b }) => {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const delta = max - Math.min(R, G, B);
  let h = 0;
  if (delta) {
    if (max === R) h = ((G - B) / delta) % 6;
    else if (max === G) h = (B - R) / delta + 2;
    else h = (R - G) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? delta / max : 0, v: max };
};

export const hsvToHex = ({ h, s, v }) => {
  const channel = n => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return rgbToHex({ r: channel(5), g: channel(3), b: channel(1) });
};

// "4189cd" -> "#4189cd": the # is optional while typing.
const withHash = value => {
  const trimmed = String(value ?? '').trim();
  return !trimmed || trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
};

const rgbText = rgb => ({ r: `${rgb.r}`, g: `${rgb.g}`, b: `${rgb.b}` });

// A drag on the colour panel / hue bar, as a point inside it. The start point
// fixes the element's page offset, so moving over the thumb never jumps.
// onActive(true/false) brackets the drag, to hold the ScrollView still.
const useDragPoint = (onPoint, onActive) => {
  const latest = useRef({ onPoint, onActive });
  latest.current = { onPoint, onActive };
  const origin = useRef({ x: 0, y: 0 });
  return useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: ({ nativeEvent: { pageX, pageY, locationX, locationY } }) => {
          origin.current = { x: pageX - locationX, y: pageY - locationY };
          latest.current.onActive(true);
          latest.current.onPoint(locationX, locationY);
        },
        onPanResponderMove: ({ nativeEvent: { pageX, pageY } }) =>
          latest.current.onPoint(pageX - origin.current.x, pageY - origin.current.y),
        onPanResponderRelease: () => latest.current.onActive(false),
        onPanResponderTerminate: () => latest.current.onActive(false),
      }).panHandlers,
    [],
  );
};

// The swatches are Animated.Views on purpose: the wrapped View paints an opaque
// white background with the tenant body colour (src/theme/SurfaceTint.js), so a
// white pick would show as the body colour. Animated.View is not wrapped.
export const ColorSwatch = ({ color, style, children, testID }) => (
  <Animated.View testID={testID} style={[style, { backgroundColor: color }]}>
    {/* The ink inside is computed for this colour - nothing may repaint it. */}
    <SurfaceTintReset>{children}</SurfaceTintReset>
  </Animated.View>
);

const ChannelField = ({ label, value, onChangeText, testID, wide, ...inputProps }) => (
  <View style={[styles.channel, wide && styles.channelWide]}>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      style={styles.channelInput}
      autoCorrect={false}
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      {...inputProps}
    />
    <Text style={styles.channelLabel}>{label}</Text>
  </View>
);

/**
 * One colour's picker - the mobile port of web's SketchPicker modal: the
 * saturation/brightness panel, the hue bar with a preview, Hex/R/G/B fields and
 * the same preset row. No alpha: theme colours are opaque #RRGGBB (web's picker
 * shows an A field, but its save drops it too). As on web, no two of the three
 * colours may be alike.
 *
 * - label: the colour's name (Primary Color, ...).
 * - initialColor: the current colour, or the default when unset.
 * - otherColors: the other two colours, for the duplicate check.
 * - onSave(hex) / onClose().
 */
const UserColorPickerModal = ({ visible, label, initialColor, otherColors, onSave, onClose }) => {
  const initial = useMemo(() => hexToRgb(initialColor) ?? { r: 255, g: 255, b: 255 }, [initialColor]);
  // hsv is the source of truth (a grey has no hue of its own, so the bar keeps
  // its place); the fields hold what was typed until it is a valid colour.
  const hsvRef = useRef(rgbToHsv(initial));
  const [hsv, setHsv] = useState(hsvRef.current);
  const [hexDraft, setHexDraft] = useState(() => rgbToHex(initial).slice(1));
  const [rgbDraft, setRgbDraft] = useState(() => rgbText(initial));
  const [panelSize, setPanelSize] = useState({ width: 0, height: PANEL_HEIGHT });
  const [hueWidth, setHueWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const themeColors = useThemeColors();

  const picked = validThemeColor(withHash(hexDraft));
  const shown = hsvToHex(hsv);

  const commitHsv = next => {
    hsvRef.current = next;
    setHsv(next);
    setError('');
  };
  // From the panel, hue bar or a preset: every field follows.
  const applyHsv = next => {
    commitHsv(next);
    const hex = hsvToHex(next);
    setHexDraft(hex.slice(1));
    setRgbDraft(rgbText(hexToRgb(hex)));
  };
  // From a typed colour: keep the current hue for a grey.
  const hsvFromRgb = rgb => {
    const next = rgbToHsv(rgb);
    return next.s === 0 || next.v === 0 ? { ...next, h: hsvRef.current.h } : next;
  };

  const panelHandlers = useDragPoint((x, y) => {
    if (!panelSize.width) return;
    applyHsv({
      ...hsvRef.current,
      s: clamp01(x / panelSize.width),
      v: 1 - clamp01(y / panelSize.height),
    });
  }, setDragging);
  const hueHandlers = useDragPoint(x => {
    if (!hueWidth) return;
    applyHsv({ ...hsvRef.current, h: clamp01(x / hueWidth) * 359.9 });
  }, setDragging);

  const handleHexChange = text => {
    setHexDraft(text);
    setError('');
    const rgb = hexToRgb(withHash(text));
    if (!rgb) return;
    commitHsv(hsvFromRgb(rgb));
    setRgbDraft(rgbText(rgb));
  };

  const handleChannelChange = (channel, text) => {
    const next = { ...rgbDraft, [channel]: text.replace(/[^0-9]/g, '').slice(0, 3) };
    setRgbDraft(next);
    setError('');
    const values = CHANNELS.map(c => (next[c] === '' ? NaN : Number(next[c])));
    if (values.some(n => !(n >= 0 && n <= 255))) return;
    const rgb = { r: values[0], g: values[1], b: values[2] };
    commitHsv(hsvFromRgb(rgb));
    setHexDraft(rgbToHex(rgb).slice(1));
  };

  const handlePreset = preset => {
    const rgb = hexToRgb(preset);
    applyHsv(hsvFromRgb(rgb));
    // The preset's own hex, not a round trip through hsv.
    setHexDraft(preset.slice(1));
    setRgbDraft(rgbText(rgb));
  };

  const handleSave = () => {
    if (!picked) return;
    const clash = (otherColors ?? []).some(color => validThemeColor(color) === picked);
    if (clash) {
      setError(DUPLICATE_MESSAGE);
      return;
    }
    onSave(picked);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <ModalHeader
            title={label}
            onClose={onClose}
            closeTestID={user_profile_test_ids.color_picker_close}
            radius={10}
          />
          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={!dragging}
          >
            {/* Saturation left to right, brightness top to bottom, over the pure hue. */}
            <View
              style={styles.panel}
              onLayout={e => setPanelSize(e.nativeEvent.layout)}
              testID={user_profile_test_ids.color_picker_saturation_panel}
              accessible={true}
              accessibilityLabel={user_profile_test_ids.color_picker_saturation_panel}
              {...panelHandlers}
            >
              {/* Nothing inside takes the touch, so the drag point is always the panel's own. */}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <ColorSwatch color={hsvToHex({ h: hsv.h, s: 1, v: 1 })} style={StyleSheet.absoluteFill} />
                <Svg width="100%" height="100%">
                  <Defs>
                    <LinearGradient id="userColorWhite" x1="0" y1="0" x2="1" y2="0">
                      <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
                      <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                    </LinearGradient>
                    <LinearGradient id="userColorBlack" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                      <Stop offset="1" stopColor="#000000" stopOpacity="1" />
                    </LinearGradient>
                  </Defs>
                  <Rect width="100%" height="100%" fill="url(#userColorWhite)" />
                  <Rect width="100%" height="100%" fill="url(#userColorBlack)" />
                </Svg>
              </View>
              <View
                pointerEvents="none"
                style={[
                  styles.panelThumb,
                  {
                    left: hsv.s * panelSize.width - PANEL_THUMB / 2,
                    top: (1 - hsv.v) * panelSize.height - PANEL_THUMB / 2,
                  },
                ]}
              />
            </View>

            <View style={styles.hueRow}>
              <View
                style={styles.hue}
                onLayout={e => setHueWidth(e.nativeEvent.layout.width)}
                testID={user_profile_test_ids.color_picker_hue_slider}
                accessible={true}
                accessibilityLabel={user_profile_test_ids.color_picker_hue_slider}
                {...hueHandlers}
              >
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <Svg width="100%" height="100%">
                    <Defs>
                      <LinearGradient id="userColorHue" x1="0" y1="0" x2="1" y2="0">
                        {HUE_STOPS.map((stop, i) => (
                          <Stop key={i} offset={i / (HUE_STOPS.length - 1)} stopColor={stop} />
                        ))}
                      </LinearGradient>
                    </Defs>
                    <Rect width="100%" height="100%" fill="url(#userColorHue)" />
                  </Svg>
                </View>
                <View
                  pointerEvents="none"
                  style={[styles.hueThumb, { left: (hsv.h / 360) * hueWidth - HUE_THUMB_WIDTH / 2 }]}
                />
              </View>
              <ColorSwatch
                color={shown}
                style={styles.preview}
                testID={user_profile_test_ids.color_picker_preview}
              />
            </View>

            <View style={styles.channels}>
              <ChannelField
                wide
                label="Hex"
                value={hexDraft}
                onChangeText={handleHexChange}
                maxLength={7}
                autoCapitalize="characters"
                testID={user_profile_test_ids.color_picker_hex_input}
              />
              {CHANNELS.map(channel => (
                <ChannelField
                  key={channel}
                  label={channel.toUpperCase()}
                  value={rgbDraft[channel]}
                  onChangeText={text => handleChannelChange(channel, text)}
                  maxLength={3}
                  keyboardType="number-pad"
                  testID={user_profile_test_ids.color_picker_channel_input(channel)}
                />
              ))}
            </View>

            <View style={styles.divider} />

            <View style={styles.presets}>
              {THEME_COLOR_PRESETS.map(preset => (
                <Pressable
                  key={preset}
                  onPress={() => handlePreset(preset)}
                  style={[styles.presetRing, picked === preset && styles.presetRingSelected]}
                  testID={user_profile_test_ids.color_picker_preset(preset)}
                  accessible={true}
                  accessibilityLabel={user_profile_test_ids.color_picker_preset(preset)}
                >
                  <ColorSwatch color={preset} style={styles.presetSwatch} />
                </Pressable>
              ))}
            </View>

            {error ? (
              // <Text style={styles.errorText} testID={user_profile_test_ids.color_picker_error}>
              // Red on the body, black when the body is itself red-ish (web's getSafeTextColor).
              <Text
                style={[styles.errorText, { color: themeColors.error }]}
                testID={user_profile_test_ids.color_picker_error}>
                {error}
              </Text>
            ) : null}
          </ScrollView>

          <DynamicButtonGroup style={styles.footer}>
            <DynamicButton
              testID={user_profile_test_ids.color_picker_cancel}
              title="Cancel"
              Icon={CloseMainIcon}
              onPress={onClose}
            />
            <DynamicButton
              testID={user_profile_test_ids.color_picker_save}
              title="Save"
              Icon={SaveIcon}
              onPress={handleSave}
              disabled={!picked}
            />
          </DynamicButtonGroup>
        </View>
      </View>
    </Modal>
  );
};

export default UserColorPickerModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '90%',
    backgroundColor: Colors.white,
    borderRadius: 10,
    overflow: 'hidden',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  panel: {
    height: PANEL_HEIGHT,
    borderRadius: 2,
    overflow: 'hidden',
  },
  panelThumb: {
    position: 'absolute',
    width: PANEL_THUMB,
    height: PANEL_THUMB,
    borderRadius: PANEL_THUMB / 2,
    borderWidth: 2,
    borderColor: Colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 1,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  hueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  hue: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    height: HUE_HEIGHT,
    marginRight: 8,
  },
  hueThumb: {
    position: 'absolute',
    top: -2,
    width: HUE_THUMB_WIDTH,
    height: HUE_HEIGHT + 4,
    borderRadius: 1,
    borderWidth: 1,
    borderColor: Colors.gray4,
    backgroundColor: Colors.white,
  },
  preview: {
    flexShrink: 0,
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: Colors.gray5,
  },
  channels: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  channel: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 44,
    alignItems: 'center',
  },
  channelWide: {
    flexGrow: 1.8,
    minWidth: 72,
  },
  channelInput: {
    alignSelf: 'stretch',
    minHeight: 32,
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 2,
    textAlign: 'center',
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
  },
  channelLabel: {
    marginTop: 2,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray5,
    marginVertical: 12,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetRing: {
    padding: 2,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  presetRingSelected: {
    borderColor: Colors.black3,
  },
  presetSwatch: {
    width: PRESET_SIZE,
    height: PRESET_SIZE,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: Colors.gray5,
  },
  errorText: {
    marginTop: 8,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.errorText,
  },
  footer: {
    paddingHorizontal: 10,
    paddingTop: 2,
    paddingBottom: 10,
  },
});

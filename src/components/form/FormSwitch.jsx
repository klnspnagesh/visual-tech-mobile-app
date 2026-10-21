import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import Colors from '../../utils/Colors';
import {scale} from '../../utils/Responsive';
import {formColors} from './form.styles';

const TRACK_WIDTH = 34;
const TRACK_HEIGHT = 18;
const THUMB_SIZE = 16;
const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};

/** Figma "Toggle Switch": blue track with the thumb on the right when on. */
const FormSwitch = ({value = false, onValueChange, disabled = false, testID}) => (
  <Pressable
    testID={testID}
    accessible={true}
    accessibilityLabel={testID}
    accessibilityRole="switch"
    accessibilityState={{checked: value, disabled}}
    hitSlop={HIT_SLOP}
    disabled={disabled}
    onPress={() => onValueChange?.(!value)}
    style={[styles.track, value ? styles.trackOn : styles.trackOff, disabled && styles.disabled]}>
    <View style={styles.thumb} />
  </Pressable>
);

export default React.memo(FormSwitch);

const styles = StyleSheet.create({
  track: {
    width: scale(TRACK_WIDTH),
    height: scale(TRACK_HEIGHT),
    borderRadius: scale(TRACK_HEIGHT),
    paddingHorizontal: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackOn: {
    backgroundColor: Colors.blue7,
    justifyContent: 'flex-end',
  },
  trackOff: {
    backgroundColor: formColors.border,
    justifyContent: 'flex-start',
  },
  thumb: {
    width: scale(THUMB_SIZE),
    height: scale(THUMB_SIZE),
    borderRadius: scale(THUMB_SIZE / 2),
    backgroundColor: Colors.white,
  },
  disabled: {
    opacity: 0.4,
  },
});

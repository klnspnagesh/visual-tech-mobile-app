import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import {scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import InfoIcon from '../../assets/Images/InfoMain.svg';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};
const AUTO_HIDE_MS = 4000;
const MAX_WIDTH = 200;


const InfoTooltip = ({
  text,
  iconSize = theme.iconSize.sm,
  testID,
  icon,
  align = 'left',
  accessibilityLabel,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  // Re-render on the icon-size setting: the bubble sits under the scaled icon.
  useFontSize();

  useEffect(() => {
    if (!isVisible) {
      return undefined;
    }
    const timer = setTimeout(() => setIsVisible(false), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [isVisible]);

  return (
    <View style={styles.anchor}>
      <Pressable
        testID={testID}
        accessible={true}
        accessibilityLabel={accessibilityLabel ?? text}
        accessibilityHint={accessibilityLabel ? text : undefined}
        accessibilityRole="button"
        hitSlop={HIT_SLOP}
        onPress={() => setIsVisible(prev => !prev)}>
        {icon ?? <InfoIcon width={iconSize} height={iconSize} />}
      </Pressable>
      {isVisible ? (
        <View
          style={[
            styles.bubble,
            align === 'right' ? styles.bubbleRight : styles.bubbleLeft,
            {top: scaleIconBox(iconSize) - 2},
          ]}
          pointerEvents="none">
          <Text style={styles.text}>{text}</Text>
        </View>
      ) : null}
    </View>
  );
};

export default React.memo(InfoTooltip);

const styles = StyleSheet.create({
  anchor: {
    zIndex: 10,
  },
  bubble: {
    position: 'absolute',
    width: scale(MAX_WIDTH),
    paddingHorizontal: scale(theme.spacing.sm),
    paddingVertical: scale(theme.spacing.xs),
    borderRadius: moderateScale(4),
    backgroundColor: Colors.black2,
    // Figma "Elevation 2"
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 4,
  },
  bubbleLeft: {
    left: 0,
  },
  bubbleRight: {
    right: 0,
  },
  // Figma "Tooltip Text": Medium 10 / 16, letter spacing 0.5
  text: {
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xxs,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
});

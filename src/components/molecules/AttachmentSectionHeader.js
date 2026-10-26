import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import {theme} from '../../theme';

const AttachmentSectionHeader = ({
  onPress,
  renderIcon,
  title,
  count,
  rightContent,
  containerStyle,
  titleStyle,
  iconWrapStyle,
  testID,
}) => (
  <Pressable
    testID={testID}
    accessibilityLabel={testID}
    onPress={onPress}
    style={[styles.container, containerStyle]}>
      <View style={styles.left}>
        <View style={[styles.iconWrap, iconWrapStyle]}>
          {renderIcon?.()}
        </View>
        <Text style={[styles.title, titleStyle]}>
          {count !== undefined ? `${title} (${count})` : title}
        </Text>
      </View>
      {rightContent}
  </Pressable>
);

export default AttachmentSectionHeader;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 34,
    paddingVertical: 2,
    paddingLeft: 2,
    paddingRight: 8,
    backgroundColor: '#fff',
  },
  left: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: theme.fontSize.px26,
    height: theme.fontSize.px26,
    borderRadius: 8,

    alignItems: 'center',
    justifyContent: 'center',

    overflow: 'hidden',
  },
  title: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.sm,
    color: '#000',
    letterSpacing: 0.2,
    // marginLeft: 2,
    paddingHorizontal: 2,
    // paddingVertical: 2,
    borderRadius: 4,
  },
});

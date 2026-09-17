import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontsFamily } from '../../utils/Values';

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
    minHeight: 46,
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#fff',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,

    alignItems: 'center',
    justifyContent: 'center',

    overflow: 'hidden',
  },
  title: {
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: 14,
    color: '#000',
    letterSpacing: 0.2,
    marginLeft: 2,
    paddingHorizontal: 2,
    paddingVertical: 2,
    borderRadius: 4,
  },
});

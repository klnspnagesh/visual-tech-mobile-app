import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {scale} from '../../utils/Responsive';
import {scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {catalogTextStyles} from './catalog.styles';
import CartIcon from '../../assets/Images/CartOutline.svg';

/**
 * Figma "Catalog Cart Counter": cart icon with the number of items picked in
 * this catalog session. Hidden count while nothing is picked.
 */
const CatalogCartCount = ({count = 0, testID}) => {
  // Re-render on the icon-size setting so the box keeps up with the icon.
  useFontSize();
  const boxSize = scaleIconBox(theme.iconSize.base);

  return (
    <View
      style={{width: boxSize, height: boxSize}}
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      accessibilityValue={{now: count}}>
      <CartIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      {count > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.count} numberOfLines={1}>
            {count}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

export default React.memo(CatalogCartCount);

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -scale(theme.spacing.sm),
    right: -scale(theme.spacing.xxs),
    minWidth: scale(theme.spacing.base),
    height: scale(theme.spacing.base),
    borderRadius: scale(theme.spacing.base) / 2,
    paddingHorizontal: scale(theme.spacing.xs),
    backgroundColor: Colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    ...catalogTextStyles.tagBold,
    color: Colors.white,
  },
});

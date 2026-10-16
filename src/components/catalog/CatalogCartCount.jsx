import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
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
        <Text style={styles.count} numberOfLines={1}>
          {count}
        </Text>
      ) : null}
    </View>
  );
};

export default React.memo(CatalogCartCount);

const styles = StyleSheet.create({
  count: {
    ...catalogTextStyles.tagBold,
    position: 'absolute',
    top: -scale(theme.spacing.xs),
    right: -scale(theme.spacing.xxs),
  },
});

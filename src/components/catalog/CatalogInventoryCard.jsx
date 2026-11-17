import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import {scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {catalogColors, catalogTextStyles} from './catalog.styles';
import ShareIcon from '../../assets/Images/share.svg';
import NinePackLogo, {isNinePackLogo} from '../atoms/NinePackLogo';

const IMAGE_SIZE = 70;
const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};

/**
 * Read-only cart card (Figma "Catalog Inventory Cards" in the Registry cart):
 * optional image, title link, a status tag on the right (e.g. "16 in Stock"),
 * detail lines, price, share and the quantity box.
 *
 * imageSource: omit for items without an image slot (labor); NINE_PACK_LOGO draws <NinePackLogo>
 * tag:         { label, color? }
 * lines:       detail strings under the title
 * footerLine:  detail string above the price (e.g. "Warehouse: 152")
 * onShare:     share icon press; the icon shows either way, as in the design
 */
const CatalogInventoryCard = ({
  imageSource,
  title,
  onTitlePress,
  tag,
  lines = [],
  footerLine,
  price,
  quantity,
  onShare,
  testID,
}) => {
  // Re-render on the icon-size setting so the share box keeps up with its icon.
  useFontSize();
  const shareSize = scaleIconBox(scale(theme.iconSize.base));

  return (
    <View style={styles.card} testID={testID}>
      {imageSource ? (
        <View style={styles.imageFrame}>
          {isNinePackLogo(imageSource) ? (
            <View style={styles.logo}>
              <NinePackLogo
                width={scale(theme.iconSize.xl)}
                height={scale(theme.iconSize.xxl)}
              />
            </View>
          ) : (
            <Image source={imageSource} style={styles.image} resizeMode="contain" />
          )}
        </View>
      ) : null}

      <View style={styles.content}>
        <View style={styles.header}>
          <Pressable
            style={styles.title}
            disabled={!onTitlePress}
            accessible={true}
            accessibilityRole="link"
            accessibilityLabel={testID ? `${testID}_title` : undefined}
            testID={testID ? `${testID}_title` : undefined}
            onPress={onTitlePress}>
            <Text style={catalogTextStyles.link} numberOfLines={1}>
              {title}
            </Text>
          </Pressable>
          {tag ? (
            <Text style={[catalogTextStyles.tagBold, styles.tag, {color: tag.color ?? catalogColors.active}]}>
              {tag.label}
            </Text>
          ) : null}
        </View>
        {lines.map(line => (
          <Text key={line} style={styles.line} numberOfLines={1}>
            {line}
          </Text>
        ))}

        <View style={styles.bottom}>
          <View style={styles.cost}>
            {footerLine ? <Text style={styles.line}>{footerLine}</Text> : null}
            <View style={styles.price}>
              <Text style={styles.currency}>$</Text>
              <Text style={catalogTextStyles.bodyBold}>{price}</Text>
            </View>
          </View>
          <View style={styles.actions}>
            <Pressable
              style={[styles.shareButton, {width: shareSize, height: shareSize}]}
              hitSlop={HIT_SLOP}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={testID ? `${testID}_share` : undefined}
              testID={testID ? `${testID}_share` : undefined}
              onPress={onShare}>
              <ShareIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
            </Pressable>
            <View style={styles.quantityBox}>
              <Text style={styles.quantityText}>{quantity}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export default React.memo(CatalogInventoryCard);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: scale(theme.spacing.sm),
    paddingLeft: scale(theme.spacing.xs),
    paddingRight: scale(theme.spacing.sm),
    paddingVertical: scale(theme.spacing.xs),
    borderWidth: 1,
    borderColor: catalogColors.border,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: catalogColors.surface,
  },
  imageFrame: {
    width: scale(IMAGE_SIZE),
    height: scale(IMAGE_SIZE),
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: catalogColors.surface,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.3,
    shadowRadius: 2.5,
    elevation: 2,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: moderateScale(theme.radius.base),
  },
  logo: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scale(theme.spacing.xs),
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  tag: {
    flexShrink: 1,
  },
  line: {
    ...catalogTextStyles.body,
    color: catalogColors.strongText,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  cost: {
    flex: 1,
  },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xxs),
  },
  currency: {
    ...catalogTextStyles.tag,
    color: catalogColors.strongText,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.md),
  },
  shareButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityBox: {
    minWidth: scale(32),
    minHeight: scale(32),
    paddingHorizontal: scale(theme.spacing.sm),
    paddingVertical: scale(theme.spacing.xs),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: catalogColors.border,
    borderRadius: moderateScale(theme.radius.base),
  },
  quantityText: {
    ...catalogTextStyles.sectional,
    color: catalogColors.text,
  },
});

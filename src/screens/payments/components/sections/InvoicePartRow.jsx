import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import PartImage, { usePartImage } from '../../../Parts/PartImage';


const InvoicePartRow = ({ part, partslogo, testID, leading, children }) => {
  const partImage = usePartImage(part?.image_url);
  const price = Number(part?.net_price ?? part?.unit_price ?? 0);
  return (
    <View style={styles.card} testID={testID}>

      <View style={styles.headerRow}>
        {!!leading && <View style={styles.leading}>{leading}</View>}
        <Text style={styles.title} numberOfLines={1}>
          {part?.manufacturer_description || part?.part_number}
        </Text>
        {!!part?.LineStatus && (
          <View style={styles.statusBadge}>
            <Text style={styles.statusText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
              {part.LineStatus}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.row}>
        <PartImage
          image={partImage}
          fallbackSource={partslogo}
          style={styles.image}
          logoSize={theme.iconSize.lg}
        />
        <View style={styles.body}>

          <View style={styles.metaRow}>
            {!!part?.part_number && (
              <Text style={[styles.meta, styles.metaText]} numberOfLines={1}>
                Part # : {part.part_number}
              </Text>
            )}
            {!!part?.WhsCode && (
              <Text style={[styles.meta, styles.metaText]} numberOfLines={1}>
                Whs : {part.WhsCode}
              </Text>
            )}
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>
              ${price.toFixed(2)}
              <Text style={styles.meta}>{`   ${
                part?.quantity_on_hand ?? 0
              } in Stock`}</Text>
            </Text>
            <View style={styles.qtyBadge}>
              <Text style={styles.qtyText}>{part?.line_item_count || 0}</Text>
            </View>
          </View>
        </View>
      </View>
      {children}
    </View>
  );
};

export default React.memo(InvoicePartRow);

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
    padding: 10,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  leftGroup: {
    width: 48,
    alignItems: 'flex-start',
    gap: 6,
  },
  leading: {},
  image: {
    width: 48,
    height: 48,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.gray5,
    backgroundColor: Colors.white,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  statusBadge: {
    flexShrink: 0,
    backgroundColor: Colors.blue7,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  statusText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.px11,
    color: Colors.white,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  meta: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px11,
    color: Colors.gray6,
  },
  metaText: {
    flexShrink: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    // marginTop: 2,
    marginTop: 6,
  },
  price: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  qtyBadge: {
    flexShrink: 0,
    minWidth: 32,
    borderWidth: 1.5,
    borderColor: Colors.blue7,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignItems: 'center',
  },
  qtyText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
});

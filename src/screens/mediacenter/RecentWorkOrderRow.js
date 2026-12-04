import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { theme } from '../../theme';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import FileIcon from '../../assets/Images/File.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { renameText } from '../../Hooks/usePageNames';
import { media_center_test_ids } from '../../utils/AutomationTestId';

// The web File Room shows these as "LUNCH #<number>", without customer or note.
export const LUNCH_REFERENCE_TYPE = 120;

// One row of File Room's "Recently Viewed Work Orders" - same fields as the web's
// row: name #number, customer and the memory-board note when there is one.
// onPress(item): opens the work order's details when it's on the device (lunch rows don't open).
const RecentWorkOrderRow = ({ item, onPress }) => {
  const isLunch = item?.reference_type === LUNCH_REFERENCE_TYPE;
  const number =
    MathTruncHandler(item?.work_order_interface_number) ||
    (!isLunch && MathTruncHandler(item?.work_order_id));
  const title = isLunch ? Strings.LUNCH : item?.work_order_name;
  const rowId = MathTruncHandler(item?.work_order_id) ?? item?.recent_view_id;

  return (
    // OLD: <View style={styles.card} testID={media_center_test_ids.media_center_recent_wo_item(rowId)}>
    <Pressable
      style={styles.card}
      disabled={isLunch || !onPress}
      onPress={() => onPress(item)}
      testID={media_center_test_ids.media_center_recent_wo_item(rowId)}
      accessibilityLabel={media_center_test_ids.media_center_recent_wo_item(rowId)}>

      <View style={styles.titleRow}>
        <FileIcon width={theme.iconSize.px22} height={theme.iconSize.px22} style={styles.icon} />
        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.titleText}>
          {title}
        </Text>
        {!!number && <Text style={styles.numberText}>{` #${number}`}</Text>}
      </View>
      {!isLunch && (
        <>
          <View style={styles.fieldRow}>
            <Text style={styles.label}>{renameText(Strings.CUSTOMERNAMEDETAILS)}</Text>
            <Text numberOfLines={1} ellipsizeMode="tail" style={styles.value}>
              {item?.customer?.customer_name}
            </Text>
          </View>
          {!!item?.note && (
            <View style={styles.fieldRow}>
              <Text style={styles.label}>Note :</Text>
              <Text style={styles.value}>{item.note}</Text>
            </View>
          )}
        </>
      )}
    </Pressable>
  );
};

export default React.memo(RecentWorkOrderRow);

const styles = StyleSheet.create({
  card: {
    width: '97%',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 5,
    marginTop: 5,
    paddingBottom: 5,
    backgroundColor: Colors.white,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    marginTop: 5,
  },
  icon: {
    flexShrink: 0,
    marginRight: 5,
  },
  titleText: {
    flexShrink: 1,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  numberText: {
    flexShrink: 0,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  fieldRow: {
    flexDirection: 'row',
    paddingHorizontal: 7,
    marginTop: 3,
  },
  label: {
    flexShrink: 0,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  value: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    marginLeft: 5,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
});

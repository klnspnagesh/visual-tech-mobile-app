import React, {useCallback} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import CustomText from '../../../components/atoms/CustomText';
import {ScaleLimit, HEADER_SCALE_LIMIT} from '../../../theme/ScaleLimit';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import {useWoListOrderStore} from '../Store/WoListOrderStore';
import BackIcon from '../../../assets/Images/HeaderBack.svg';
import SaveIcon from '../../../assets/Images/save.svg';

const HIT_SLOP = {top: 12, bottom: 12, left: 12, right: 12};
const ICON_SIZE = 26;

// Stands in for the Work Orders header while the list is reordered: the back
// arrow leaves without saving, Save keeps the new order. Laid out like Header
// (same side columns and title) so the bar doesn't jump when it swaps in.
const WoReorderHeader = ({title, headerStyle, textColor, textSize}) => {
  const onCancel = useCallback(() => useWoListOrderStore.getState().stopReordering(), []);
  const onSave = useCallback(() => useWoListOrderStore.getState().saveDraft(), []);

  return (
    <View>
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
        <View style={headerStyle}>
          <View style={styles.leftColumn}>
            <Pressable
              testID={work_order_test_ids.work_order_list_reorder_cancel}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_list_reorder_cancel}
              accessibilityRole="button"
              hitSlop={HIT_SLOP}
              onPress={onCancel}>
              <BackIcon width={ICON_SIZE} height={ICON_SIZE} />
            </Pressable>
          </View>
          <View style={styles.titleColumn}>
            <CustomText
              txtStyle={styles.title(textColor, textSize)}
              text={title}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            />
          </View>
          <View style={styles.rightColumn}>
            <Pressable
              testID={work_order_test_ids.work_order_list_reorder_save}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_list_reorder_save}
              accessibilityRole="button"
              hitSlop={HIT_SLOP}
              onPress={onSave}>
              <SaveIcon width={ICON_SIZE} height={ICON_SIZE} />
            </Pressable>
          </View>
        </View>
      </ScaleLimit>
      <View style={styles.borderLine} />
    </View>
  );
};

export default React.memo(WoReorderHeader);

const styles = StyleSheet.create({
  leftColumn: {justifyContent: 'center', minWidth: '25%', alignItems: 'flex-start', minHeight: 40, marginTop: 2},
  rightColumn: {justifyContent: 'center', minWidth: '25%', alignItems: 'flex-end', minHeight: 40, marginTop: 2},
  titleColumn: {flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, marginTop: 2},
  title: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: theme.letterSpacing.tight,
  }),
  borderLine: {width: '100%', height: 2, backgroundColor: Colors.blue7},
});

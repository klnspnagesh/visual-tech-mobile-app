import React from 'react';
import {View, Text, Pressable, StyleSheet, ActivityIndicator} from 'react-native';

import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import SaveIcon from '../../../../assets/Images/save.svg';

const TaskScreenHeader = ({
  fontSize,
  title = 'Create Task',
  onBack,
  onSave,
  saveDisabled,
  saving,
  onTitlePress,
  backTestID,
  saveTestID,
}) => (
  <>
    <View style={styles.headerRow}>
      <Pressable
        testID={backTestID}
        accessible={true}
        accessibilityLabel={backTestID}
        hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
        onPress={onBack}>
        <View style={styles.emailIcon}>
          <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
        </View>
      </Pressable>
      <Pressable style={styles.titleView} onPress={onTitlePress}>
        <Text style={styles.titleText(fontSize)} numberOfLines={1}>
          {title}
        </Text>
      </Pressable>
      <Pressable
        testID={saveTestID}
        accessible={true}
        accessibilityLabel={saveTestID}
        style={styles.savebtn}
        onPress={onSave}
        disabled={saveDisabled || saving}>
        {/* While the task is being sent: a loader in the save icon's place
            (same box, so the header doesn't shift). */}
        {saving ? (
          <ActivityIndicator size="small" color={Colors.blue7} />
        ) : (
          <SaveIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
        )}
      </Pressable>
    </View>
    <View style={styles.divider} />
  </>
);

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  titleView: {
    flex: 1,
    alignItems: 'center',
  },
  titleText: fontSize => ({
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  }),
  emailIcon: {padding: 3},
  savebtn: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 29,
    width: 29,
    marginTop: 3,
  },
  divider: {
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 3,
  },
});

export default TaskScreenHeader;

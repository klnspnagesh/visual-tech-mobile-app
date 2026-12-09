import React from 'react';
import {Platform, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import {moderateScale, scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';
import textStyles from '../../details/estimateDetails.styles';
import {DEFAULT_SECTION_NAME} from '../useProposalDraft';
import PlusIcon from '../../../../assets/Images/PlusMain.svg';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {ESTIMATE_EDIT_SECTIONS_TOUR_ID} from '../EstimateEditSectionsWalkthrough';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};

/**
 * Figma "Tags" / "Hzt Scroller": one chip per proposal (selected one filled),
 * scrolling sideways, with "+" for a new proposal at the end.
 */
const ProposalSectionChips = ({sections, selectedKey, onSelect, onAdd}) => {
  const tourRef = useWalkthroughTarget(ESTIMATE_EDIT_SECTIONS_TOUR_ID, 'chips');
  return (
  <View ref={tourRef} collapsable={false} style={styles.card}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.chips}>
      {sections.map(section => {
        const isSelected = section.key === selectedKey;
        return (
          <Pressable
            key={section.key}
            testID={estimate_edit_sections_test_ids.section_chip(section.key)}
            accessible={true}
            accessibilityLabel={estimate_edit_sections_test_ids.section_chip(section.key)}
            accessibilityRole="button"
            accessibilityState={{selected: isSelected}}
            onPress={() => onSelect(section.key)}
            style={[styles.chip, isSelected ? styles.chipSelected : styles.chipIdle]}>
            <Text
              style={[textStyles.secondaryText, isSelected && styles.chipSelectedText]}
              numberOfLines={1}>
              {section.name.trim() || DEFAULT_SECTION_NAME}
            </Text>
          </Pressable>
        );
      })}

      {onAdd && (
        <Pressable
          style={styles.addChip}
          testID={estimate_edit_sections_test_ids.add_section}
          accessible={true}
          accessibilityLabel={estimate_edit_sections_test_ids.add_section}
          accessibilityRole="button"
          hitSlop={HIT_SLOP}
          onPress={onAdd}>
          <PlusIcon width={theme.iconSize.xs} height={theme.iconSize.xs} />
        </Pressable>
      )}
    </ScrollView>
  </View>
  );
};

export default React.memo(ProposalSectionChips);

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.sm),
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.3,
    shadowRadius: 1.25,
    elevation: 2,
  },
  chips: {
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
  },
  chip: {
    minHeight: scale(28),
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.xs),
    justifyContent: 'center',
    borderRadius: moderateScale(20),
  },
  chipIdle: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
  },
  chipSelected: {
    backgroundColor: Colors.FAB_BTNCOLOR,
    // iOS only: Android `elevation` on this chip draws a square shadow box
    // behind the rounded pill.
    ...Platform.select({
      ios: {
        shadowColor: Colors.black,
        shadowOffset: {width: 0, height: 0},
        shadowOpacity: 0.3,
        shadowRadius: 1.25,
      },
    }),
  },
  chipSelectedText: {
    color: Colors.white,
  },
  addChip: {
    minHeight: scale(28),
    paddingHorizontal: scale(theme.spacing.md),
    justifyContent: 'center',
    borderRadius: moderateScale(24),
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    backgroundColor: Colors.TXTINPT,
  },
});

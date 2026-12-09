import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {FormSwitch} from '../../../../components/form';
import InfoTooltip from '../../../../components/molecules/InfoTooltip';
import {theme} from '../../../../theme';
import {scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';
import textStyles from '../../details/estimateDetails.styles';
import {formatMoney} from '../proposalTotals';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {ESTIMATE_EDIT_SECTIONS_TOUR_ID} from '../EstimateEditSectionsWalkthrough';
import {renameText} from '../../../../Hooks/usePageNames';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};
// Figma "Info w/ Tooltip" text.
const ACCEPT_IN_FULL_HINT = 'Click to enable the estimate to be partially accepted.';

/**
 * Figma "Top": Accept in Full switch (with its info tooltip) and the
 * Estimate Total link that opens the totals breakdown.
 */
const ProposalAcceptBar = ({acceptInFull, onAcceptInFullChange, total, onTotalPress}) => {
  const tourRef = useWalkthroughTarget(ESTIMATE_EDIT_SECTIONS_TOUR_ID, 'acceptInFull');
  return (
  <View ref={tourRef} collapsable={false} style={styles.bar}>
    <View style={styles.acceptInFull}>
      <Text style={textStyles.secondaryText}>Accept in Full</Text>
      <FormSwitch
        value={acceptInFull}
        onValueChange={onAcceptInFullChange}
        testID={estimate_edit_sections_test_ids.accept_in_full}
      />
      <InfoTooltip
        text={renameText(ACCEPT_IN_FULL_HINT)}
        testID={estimate_edit_sections_test_ids.accept_in_full_info}
      />
    </View>

    <Pressable
      style={styles.total}
      testID={estimate_edit_sections_test_ids.estimate_total}
      accessible={true}
      accessibilityLabel={estimate_edit_sections_test_ids.estimate_total}
      accessibilityRole="button"
      hitSlop={HIT_SLOP}
      onPress={onTotalPress}>
      <Text style={[textStyles.secondaryText, styles.underline]}>{renameText('Estimate Total')}</Text>
      <Text style={textStyles.secondaryText}>
        $<Text style={textStyles.boldText}>{formatMoney(total).slice(1)}</Text>
      </Text>
    </Pressable>
  </View>
  );
};

export default React.memo(ProposalAcceptBar);

const styles = StyleSheet.create({
  // Wraps the total under Accept in Full once larger text no longer fits one line.
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    rowGap: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.md),
    // The tooltip floats over the proposal chips below.
    zIndex: 10,
    elevation: 10,
  },
  acceptInFull: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
    zIndex: 10,
  },
  total: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flexShrink: 1,
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
    // Stays right-aligned when wrapped onto its own line.
    marginLeft: 'auto',
  },
  underline: {
    textDecorationLine: 'underline',
  },
});

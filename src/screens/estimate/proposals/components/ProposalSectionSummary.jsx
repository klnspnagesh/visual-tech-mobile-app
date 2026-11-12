import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {FormCheckbox} from '../../../../components/form';
import {theme} from '../../../../theme';
import {scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';
import textStyles from '../../details/estimateDetails.styles';
import {formatMoney} from '../proposalTotals';

/** Figma "Total + Check": section total and Mark as Optional. */
const ProposalSectionSummary = ({total, isOptional, onToggleOptional, canEdit = true}) => (
  <View style={styles.row}>
    <Text style={[textStyles.secondaryText, styles.total]}>
      <Text style={textStyles.boldText}>Total: </Text>
      {formatMoney(total)}
    </Text>
    {canEdit && (
      <View style={styles.optional}>
        <FormCheckbox
          checked={isOptional}
          onChange={onToggleOptional}
          label="Optional"
          testID={estimate_edit_sections_test_ids.mark_optional}
        />
      </View>
    )}
  </View>
);

export default React.memo(ProposalSectionSummary);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  total: {
    flexShrink: 1,
  },
  // Wraps under the total at large text, still right-aligned.
  optional: {
    marginLeft: 'auto',
  },
});

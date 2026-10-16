import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {FormCheckbox} from '../../../../components/form';
import {theme} from '../../../../theme';
import {scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';
import textStyles from '../../details/estimateDetails.styles';
import {formatMoney} from '../proposalTotals';

/** Figma "Total + Check": section total and Mark as Optional. */
const ProposalSectionSummary = ({total, isOptional, onToggleOptional}) => (
  <View style={styles.row}>
    <Text style={textStyles.secondaryText}>
      <Text style={textStyles.boldText}>Total: </Text>
      {formatMoney(total)}
    </Text>
    <FormCheckbox
      checked={isOptional}
      onChange={onToggleOptional}
      label="Optional"
      testID={estimate_edit_sections_test_ids.mark_optional}
    />
  </View>
);

export default React.memo(ProposalSectionSummary);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
  },
});

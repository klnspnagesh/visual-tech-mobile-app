import React from 'react';
import {StyleSheet, Text} from 'react-native';
import {FormSection} from '../../../../components/form';
import WoAssignmentCard from '../../../workorder/workorder/WoAssignmentCard';
import {estimate_details_test_ids} from '../../../../utils/AutomationTestId';
import {theme} from '../../../../theme';
import {scale} from '../../../../utils/Responsive';
import textStyles from '../estimateDetails.styles';
import ClipboardIcon from '../../../../assets/Images/ClipboardMain.svg';
import PlusIcon from '../../../../assets/Images/PlusMain.svg';
import {useRenamedText} from '../../../../Hooks/usePageNames';

const EMPTY_LIST = [];

/**
 * Figma "Work Orders Section": work orders tied to the estimate, rendered
 * with the existing work order card.
 *
 * TODO: nothing links a work order to an estimate yet, so this is always
 * empty; pass the linked assignment ids once that link exists.
 */
const EstimateDetailWorkOrdersSection = ({assignmentIds = EMPTY_LIST, navigation}) => {

  const rt = useRenamedText();
  return (
  <FormSection
    title={`Work Orders (${assignmentIds.length})`}
    Icon={ClipboardIcon}
    testID={estimate_details_test_ids.work_orders_section}
    bodyStyle={styles.body}
    rightAccessory={<PlusIcon width={theme.iconSize.base} height={theme.iconSize.base} />}>
    <Text style={textStyles.secondaryText}>{rt('Work Orders tied to the Estimate')}</Text>
    {assignmentIds.map(assignmentId => (
      <WoAssignmentCard key={assignmentId} assignmentId={assignmentId} navigation={navigation} />
    ))}
  </FormSection>
  );
};

export default React.memo(EstimateDetailWorkOrdersSection);

const styles = StyleSheet.create({
  body: {
    paddingLeft: scale(theme.spacing.sm),
    paddingRight: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.xs),
  },
});

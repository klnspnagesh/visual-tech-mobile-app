import React, { use } from 'react';
import {theme} from '../../../../theme';
import { StyleSheet, View, Pressable, ActivityIndicator } from 'react-native';
import SendIcon from '../../../../assets/Images/send.svg';
import CollectIcon from '../../../../assets/Images/InvoiceFilled.svg';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import AddWarrantyIcon from '../../../../assets/Images/Shieldadd.svg';
import WarrantyClaimedIcon from '../../../../assets/Images/ShieldCheckBlack.svg';
import { ContentTypes } from '../../../../utils/constants';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import Colors from '../../../../utils/Colors';
import { getRolePermission } from '../../../../utils/rolePermissions';

const StepNameIconsHeader = ({
  item,
  sono,
  assignmentId,
  IconComponent,
  iconSize = 30,
  handleCheckbox,
  onOpenAttachPicker,
  onSendRequest,
  onCollectPayment,
  onAddWarranty,
  hasWarrantyClaim,
  isWarrantyClaimLoading,
}) => {
  const statusData = useLabourStore((state) => state.statusData);
  const isCollectPayment = item?.type === ContentTypes.COLLECTPAYMENT;
  const isAddWarranty = item?.type === ContentTypes.ADDWARRENTY;
  const canViewWarranty = getRolePermission('warranty.view');
  const canCollectPayment = getRolePermission('workOrders.details.paymentCollection.collect');
  return (
    // Wraps: the name keeps at least 55% of the row, and when the action icons
    // (which grow with the icon size and the device font size) no longer fit
    // beside it they drop to their own line, right-aligned, instead of being
    // drawn over the name.
    <View style={styles.headerRow}>

 
      
      <View style={styles.stepIcon} testID={item?.type} accessible={true} accessibilityLabel={item?.type}>
        <IconComponent width={iconSize} height={iconSize} />
      </View>

      <View style={styles.stepName}>
        <RenderStepNameView item={item} />
      </View>
      <View style={[styles.stepRightSideIcons, (isCollectPayment || isAddWarranty) && styles.stepRightSideIconsWide]}>
        {isCollectPayment && canCollectPayment && statusData?.complete_status !== 1 && (
          <>
            <Pressable testID={workflows_test_ids.workflow_step_header_collect_payment(item?.workorder_step_id)} onPress={onCollectPayment} hitSlop={styles.hitSlop} accessible={true} accessibilityLabel="collect-payment" style={styles.paymentIcon}>
              <CollectIcon width={theme.iconSize.base} height={theme.iconSize.base} />
            </Pressable>
          </>
        )}
        {isAddWarranty && canViewWarranty && (
          isWarrantyClaimLoading ? (
            <View style={[styles.paymentIcon, styles.warrantyIconSize]}>
              <ActivityIndicator size="small" color={Colors.blue7} />
            </View>
          ) : hasWarrantyClaim ? (
            <View style={styles.paymentIcon} accessible={true} accessibilityLabel="Warranty Claimed">
              <WarrantyClaimedIcon width={theme.iconSize.base} height={theme.iconSize.base} style={{ marginTop: 4 }} />
            </View>
          ) : (
            <Pressable
              onPress={onAddWarranty}
              testID={workflows_test_ids.workflow_step_header_add_warranty(item?.workorder_step_id)}
              accessible={true}
              accessibilityLabel="Add Warranty"
              style={styles.paymentIcon}
            >
              <AddWarrantyIcon width={theme.iconSize.base} height={theme.iconSize.base} style={{ marginTop: 4 }} />
            </Pressable>
          )
        )}
        {(item?.type !== 'Complete Form' && statusData?.complete_status !== 1) &&
          <>
            <RenderAttachmentIconButton item={item} sono={sono} assignmentId={assignmentId} onOpenAttachPicker={onOpenAttachPicker}/>
            <RenderNoteIconButton item={item} sono={sono} assignmentId={assignmentId}/>
          </>
        }
        {statusData?.complete_status !== 1 && <CheckMarakIconComponent
          item={item}
          sono={sono}
          assignmentId={assignmentId}
          handleCheckbox={handleCheckbox}
        />}
      </View>
    </View>
  );
};

export default React.memo(StepNameIconsHeader);
const styles = StyleSheet.create({
    headerRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        rowGap: 4,
        paddingVertical: 3,
    },
    // flexBasis 0 spelled out: the plain `flex: 1` shorthand let a long
    // single-word name hold its full width here. The floor is fixed, not a %:
    // icons stay on the name's row at default size, and only drop below it
    // once they have grown enough to squeeze the name past it.
    stepName: {
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: 0,
        minWidth: 100,
        justifyContent: 'center',
    },
    stepIcon: {
        minWidth: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Floors, not fixed widths, and never squeezed: a fixed 104 / 152 was
    // narrower than the icons once they grew, so they spilled over the name.
    stepRightSideIcons: {
        flexDirection: 'row',
        minWidth: 104,
        flexShrink: 0,
        marginLeft: 'auto',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginRight:3
    },
    stepRightSideIconsWide: {
        minWidth: 152,
    },
    hitSlop: { top: 10, bottom: 10, left: 5, right: 5 },
    paymentIcon: { marginRight: 12 },
    warrantyIconSize: { width: 24, height: 24, justifyContent: 'center', alignItems: 'center' },
})
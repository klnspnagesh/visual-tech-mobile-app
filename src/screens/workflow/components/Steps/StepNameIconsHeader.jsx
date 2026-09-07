import React, { use } from 'react';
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
  // Module-level Warranty "View" gates the whole feature; the Details view flag
  // gates the screen the icon opens. Both must be granted for the icon to show.
  const canViewWarrantyDetails =
    getRolePermission('warranty.view') && getRolePermission('warranty.details.view');
  const canCollectPayment = getRolePermission('workOrders.details.paymentCollection.collect');
  return (
    <View style={{ flexDirection: 'row',paddingVertical:3}}>

 
      
      <View style={styles.stepIcon} testID={item?.type} accessible={true} accessibilityLabel={item?.type}>
        <IconComponent width={iconSize} height={iconSize} />
      </View>

      <View style={{ flex: 1, justifyContent:"center"}}>
        <RenderStepNameView item={item} />
      </View>
      <View style={[styles.stepRightSideIcons, (isCollectPayment || isAddWarranty) && styles.stepRightSideIconsWide]}>
        {isCollectPayment && canCollectPayment && statusData?.complete_status !== 1 && (
          <>
            <Pressable onPress={onCollectPayment} hitSlop={styles.hitSlop} accessible={true} accessibilityLabel="collect-payment" style={styles.paymentIcon}>
              <CollectIcon width={24} height={24} />
            </Pressable>
          </>
        )}
        {isAddWarranty && canViewWarrantyDetails && (
          isWarrantyClaimLoading ? (
            <ActivityIndicator size="small" color={Colors.blue7} style={{ marginTop: 4 }} />
          ) : hasWarrantyClaim ? (
            <WarrantyClaimedIcon width={24} height={24} style={{ marginTop: 4 }} />
          ) : (
            <Pressable
              onPress={onAddWarranty}
              testID={workflows_test_ids.workflow_add_warranty}
              accessible={true}
              accessibilityLabel="Add Warranty"
              style={styles.paymentIcon}
            >
              <AddWarrantyIcon width={24} height={24} style={{ marginTop: 4 }} />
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
    stepIcon: {
        width: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepRightSideIcons: {
        flexDirection: 'row',
        width: 104,
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginRight:3
    },
    stepRightSideIconsWide: {
        width: 152,
    },
    hitSlop: { top: 10, bottom: 10, left: 5, right: 5 },
    paymentIcon: { marginRight: 12 },
})
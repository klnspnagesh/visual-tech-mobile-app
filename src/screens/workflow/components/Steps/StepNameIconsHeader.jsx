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
              testID={workflows_test_ids.workflow_add_warranty}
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
    warrantyIconSize: { width: 24, height: 24, justifyContent: 'center', alignItems: 'center' },
})
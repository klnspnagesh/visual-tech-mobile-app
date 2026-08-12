import React, { use } from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import SendIcon from '../../../../assets/Images/send.svg';
import CollectIcon from '../../../../assets/Images/InvoiceFilled.svg';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { ContentTypes } from '../../../../utils/constants';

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
}) => {
  const statusData = useLabourStore((state) => state.statusData);
  const isCollectPayment = item?.type === ContentTypes.COLLECTPAYMENT;
  return (
    <View style={{ flexDirection: 'row',paddingVertical:3}}>

      <View style={styles.stepIcon} testID={item?.type} accessible={true} accessibilityLabel={item?.type}>
        <IconComponent width={iconSize} height={iconSize} />
      </View>

      <View style={{ flex: 1, justifyContent:"center"}}>
        <RenderStepNameView item={item} />
      </View>
      <View style={[styles.stepRightSideIcons, isCollectPayment && styles.stepRightSideIconsWide]}>
        {isCollectPayment && statusData?.complete_status !== 1 && (
          <>
            <Pressable onPress={onSendRequest} hitSlop={styles.hitSlop} accessible={true} accessibilityLabel="send-payment-request" style={styles.paymentIcon}>
              <SendIcon width={24} height={24} />
            </Pressable>
            <Pressable onPress={onCollectPayment} hitSlop={styles.hitSlop} accessible={true} accessibilityLabel="collect-payment" style={styles.paymentIcon}>
              <CollectIcon width={24} height={24} />
            </Pressable>
          </>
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
import React, { use } from 'react';
import { ActivityIndicator, StyleSheet, Pressable, View } from 'react-native';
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

const StepNameIconsHeader = ({
  item,
  sono,
  assignmentId,
  IconComponent,
  iconSize = 30,
  handleCheckbox,
  onOpenAttachPicker,
  onAddWarranty,
  hasWarrantyClaim,
  isWarrantyClaimLoading,
}) => {
  const statusData = useLabourStore((state) => state.statusData);
  return (
    <View style={{ flexDirection: 'row',paddingVertical:3}}>

 
      
      <View style={styles.stepIcon} testID={item?.type} accessible={true} accessibilityLabel={item?.type}>
        <IconComponent width={iconSize} height={iconSize} />
      </View>

      <View style={{ flex: 1, justifyContent:"center"}}>
        <RenderStepNameView item={item} />
      </View>
      {item?.type === ContentTypes.ADDWARRENTY && (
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
          >
            <AddWarrantyIcon width={24} height={24} style={{ marginTop: 4 }} />
          </Pressable>
        )
      )}
      <View style={styles.stepRightSideIcons}>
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
})
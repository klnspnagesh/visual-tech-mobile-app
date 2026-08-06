import React, { use } from 'react';
import { StyleSheet, View } from 'react-native';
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
      <View style={styles.stepRightSideIcons}>
        {(item?.type !== 'Complete Form' && item?.type !== ContentTypes.COLLECTPAYMENT && statusData?.complete_status !== 1) &&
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
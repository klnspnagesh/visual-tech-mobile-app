import React, {memo} from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { useFontSize } from '../../../../components/FontSizeContext';
import { ChildSerisStepsStyles } from '../../ChildSerisStepsStyles';
import { ChildrenworkflowStyles } from '../../ChildrenworkflowStyles';
import { ContentTypes } from '../../../../utils/constants';
import Colors from '../../../../utils/Colors';

const RenderStepNameView = ({item, isChildren=false}) => {
    const orientation = HandleModeChange();
    const { fontSize } = useFontSize();
  const completedChildrenSteps =
    (item?.children?.filter(
      step => step?.step_complete === 1 || step?.step_complete === '1'
    )?.length || 0) +
    ((item?.step_complete == 1) ? 1 : 0);
    return (
      <View style={isChildren ? ChildSerisStepsStyles.nameTextView(orientation) : WorkflowLatestStyles.nameTextView(orientation)}>
        <View style={styles.flexRowAlignCenter}>
          <Text style={isChildren ? ChildSerisStepsStyles.StepName(fontSize) : WorkflowLatestStyles.StepName(fontSize)}>
            {item?.name}: 
            {item?.step_required && (
              <Text style={isChildren ? ChildrenworkflowStyles.required(fontSize) : WorkFlowStyles.required(fontSize)}> *</Text>
            )}
            {item?.type === ContentTypes.CREATESERIES && 
            (<Text style={{ color: Colors.gray10,fontSize:12}}>{' '}({completedChildrenSteps}/{item?.children?.length + 1})</Text>)
            }
          </Text>
          {item?.resallowCustomerView && (
            <EyeIcon
              width={20}
              height={20}
              style={styles.eyeIcon} // Space and vertical alignment
            />
          )}
        </View>
      </View>
    );
  };
export default memo(RenderStepNameView)
  const styles = StyleSheet.create({

    flexRowAlignCenter: { flexDirection: 'row', alignItems: 'center' },
      eyeIcon: { marginLeft: 5, alignSelf: 'center' },
  })

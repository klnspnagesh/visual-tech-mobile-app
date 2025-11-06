import React, {memo} from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { useFontSize } from '../../../../components/FontSizeContext';
import { ChildSerisStepsStyles } from '../../ChildSerisStepsStyles';
import { ChildrenworkflowStyles } from '../../ChildrenworkflowStyles';

const RenderStepNameView = ({item, isChildren=false}) => {
    const orientation = HandleModeChange();
    const { fontSize } = useFontSize();

    return (
      <View style={isChildren ? ChildSerisStepsStyles.nameTextView(orientation) : WorkflowLatestStyles.nameTextView(orientation)}>
        <View style={styles.flexRowAlignCenter}>
          <Text style={isChildren ? ChildSerisStepsStyles.StepName(fontSize) : WorkflowLatestStyles.StepName(fontSize)}>
            {item?.name}
            {item?.step_required && (
              <Text style={isChildren ? ChildrenworkflowStyles.required(fontSize) : WorkFlowStyles.required(fontSize)}> *</Text>
            )}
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

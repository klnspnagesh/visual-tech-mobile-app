import React, { useCallback } from 'react';
import { View, InteractionManager, Pressable, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { IconNames, IconSizes, increaseIconSize } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { gateStepAction } from '../utils/CompletionUtils/wfCompleteEvaluation';

const CheckMarakIconComponent = ({item, sono, assignmentId, handleCheckbox}) => {
    const isComplete = item?.step_complete === 1;
    // const [check, setCheck] = useState(isComplete)
     const {  iconSize } = useFontSize()
  const checkBoxHandler = useCallback(async () => {
    await gateStepAction({
      specificStep: item,
      sono,
      assignmentId,
      onProceed: () => {
        InteractionManager.runAfterInteractions(() => {
          handleCheckbox(item)
        })
      },
    });
  }, [handleCheckbox, item, sono, assignmentId]);
    return (
      <View style={WorkFlowStyles.checkmarkView} 
        testID={isComplete ? workflows_test_ids.checkbox_complete(item?.workorder_step_id) :  workflows_test_ids.checkbox_incomplete(item?.workorder_step_id)}
        accessible={true}
        accessibilityLabel={isComplete ? workflows_test_ids.checkbox_complete(item?.workorder_step_id) :  workflows_test_ids.checkbox_incomplete(item?.workorder_step_id)}>
        <Pressable
         hitSlop={styles.hitSlopCheckMarkStyle}
         
          onPress={checkBoxHandler}
          activeOpacity={0.8}>
          <Icon
            name={isComplete ? IconNames.CHECKMARK : IconNames.STOP}
            size={increaseIconSize(IconSizes.SMALL, iconSize)}
            style={WorkFlowStyles.checkMark}
            color={isComplete ? undefined : Colors.white}
          />
        </Pressable>
      </View>
    );
  };

  export default React.memo(CheckMarakIconComponent);
  const styles = StyleSheet.create({

    hitSlopCheckMarkStyle: {top: 10, bottom: 10, left: 5, right: 10}
  });
  
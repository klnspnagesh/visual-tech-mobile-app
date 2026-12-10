import React, { useCallback } from 'react';
import { View, InteractionManager, Pressable, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import {theme, useThemeColors} from '../../../../theme';
import { IconNames } from '../../../../utils/Values';
// import Colors from '../../../../utils/Colors';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { gateStepAction } from '../utils/CompletionUtils/wfCompleteEvaluation';

const CheckMarakIconComponent = ({item, sono, assignmentId, handleCheckbox}) => {
    const isComplete = item?.step_complete === 1;
    const themeColors = useThemeColors();
    // const [check, setCheck] = useState(isComplete)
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
      // Border, tick and empty fill follow the body so the box reads on a dark body.
      <View style={[WorkFlowStyles.checkmarkView, WorkFlowStyles.checkmarkBox(), { borderColor: themeColors.bodyText }]}
        testID={isComplete ? workflows_test_ids.checkbox_complete(item?.workorder_step_id) :  workflows_test_ids.checkbox_incomplete(item?.workorder_step_id)}
        accessible={true}
        accessibilityLabel={isComplete ? workflows_test_ids.checkbox_complete(item?.workorder_step_id) :  workflows_test_ids.checkbox_incomplete(item?.workorder_step_id)}>
        <Pressable
         hitSlop={styles.hitSlopCheckMarkStyle}
         
          onPress={checkBoxHandler}
          activeOpacity={0.8}>
          <Icon
            name={isComplete ? IconNames.CHECKMARK : IconNames.STOP}
            size={theme.iconSize.sm}
            style={WorkFlowStyles.checkMark}
            // color={isComplete ? undefined : Colors.white}
            color={isComplete ? themeColors.bodyText : themeColors.body}
          />
        </Pressable>
      </View>
    );
  };

  export default React.memo(CheckMarakIconComponent);
  const styles = StyleSheet.create({

    hitSlopCheckMarkStyle: {top: 10, bottom: 10, left: 5, right: 10}
  });
  
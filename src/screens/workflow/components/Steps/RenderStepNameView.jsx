import React, {memo} from 'react'
import { Text, StyleSheet, View } from 'react-native'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { useFontSize } from '../../../../components/FontSizeContext';
import { ContentTypes, Varaitions } from '../../../../utils/constants';
import Colors from '../../../../utils/Colors';
import { Dimensions } from "react-native";
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import {theme} from '../../../../theme';

const {width, height} = Dimensions.get("window");

const RenderStepNameView = ({item, isChildren=false}) => {
const RIGHT_ICONS_WIDTH = width * 0.2;
const LEFT_ICON_WIDTH = width *0.03;
const BUFFER = width *0.02;

    const orientation = HandleModeChange();
     const maxStepNameWidth = orientation === Varaitions.LANDSCAPE ? height - RIGHT_ICONS_WIDTH - LEFT_ICON_WIDTH - BUFFER : width - RIGHT_ICONS_WIDTH - LEFT_ICON_WIDTH - BUFFER;
    const { fontSize } = useFontSize();
    const stepsById = useWorkflowDataStore(state => state.stepsById);

  function getCompletionStats(item, stepsById) {
    const completedChildren =
      item?.childrenIds
        ?.map(id => stepsById[id])
        ?.filter(step => step?.step_complete == 1)
        ?.length || 0;

    const parentDone = item?.step_complete == 1 ? 1 : 0;

    return {
      completed: completedChildren + parentDone,
      total: (item?.childrenIds?.length || 0) + 1
    };
  }

  const { completed, total } = getCompletionStats(item, stepsById);
    return (

        <>
        <Text
          style={[WorkflowLatestStyles.StepName(fontSize), {}]}
        >
            {item?.name} : 
            {item?.step_required && (
              <Text 
            style={{color:'red'}}
              > *</Text>
            )}
            {item?.type === ContentTypes.CREATESERIES && 
            (<Text style={{ color: Colors.gray10,fontSize:theme.fontSize.xs}}>{' '}({completed}/{total})</Text>)
            }
             {item?.resallowCustomerView && (
              <View>
            <EyeIcon
              width={theme.iconSize.sm}
              height={theme.iconSize.sm}
              style={styles.eyeWrapper} // Space and vertical alignment
            />
            </View>
          )}
          </Text>
         
        </>
    
    );
  };
export default memo(RenderStepNameView)
  const styles = StyleSheet.create({
     eyeWrapper: {
    marginLeft: 5,
    transform: [{ translateY: 3 }],
  },
  })

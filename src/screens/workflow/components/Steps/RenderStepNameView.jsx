import React, {memo} from 'react'
import { Text, StyleSheet } from 'react-native'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { useFontSize } from '../../../../components/FontSizeContext';
import { ContentTypes, Varaitions } from '../../../../utils/constants';
import Colors from '../../../../utils/Colors';
import { Dimensions } from "react-native";
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';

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
          // style={isChildren ? ChildSerisStepsStyles.StepName(fontSize) : WorkflowLatestStyles.StepName(fontSize)}
          style={[WorkflowLatestStyles.StepName(fontSize), {}]}
          >
            {item?.name} : 
            {item?.step_required && (
              <Text 
            style={{color:'red'}}
              > *</Text>
            )}
            {item?.type === ContentTypes.CREATESERIES && 
            (<Text style={{ color: Colors.gray10,fontSize:12}}>{' '}({completed}/{total})</Text>)
            }
          </Text>
          {item?.resallowCustomerView && (
            <EyeIcon
              width={20}
              height={20}
              style={styles.eyeIcon} // Space and vertical alignment
            />
          )}
        </>
    
    );
  };
export default memo(RenderStepNameView)
  const styles = StyleSheet.create({
    eyeIcon: { marginLeft: 5, alignSelf: 'center' },
  })

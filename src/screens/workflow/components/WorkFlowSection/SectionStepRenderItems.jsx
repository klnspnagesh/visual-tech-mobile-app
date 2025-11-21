import { View, TouchableOpacity, FlatList, Platform, StyleSheet } from "react-native";
import React, { useCallback, useMemo } from 'react'
import WorkFlowSteps from "../../WorkFlowSteps";
import { saveUserInLocalStorageAsync } from "../../../../services/LocalStorage";
import { useTabData } from "../../../../navigation/CreateTopTabContext/TabDataContext";
import { ContentTypes } from "../../../../utils/constants";
import ChildrenStepRenderItem from "./ChildrenStepRenderItem";
import { WorkFlowStyles } from "../../WorkFlowStyles";

const SectionStepRenderItems = ({
    stepId,
    hasChildren,
    completeStepLevel,
    handleCheckbox,
    navigation,
    route,
    sono,
    completeworkflowLevel,
    backwardworkflowfun
}) => {

    const { expandedSteps, setExpandedSteps } = useTabData();


    const toggleStep =  useCallback(async(workorder_step_id) => {
    
      const newSteps = {
        ...expandedSteps,
        [workorder_step_id]: !expandedSteps[workorder_step_id],
      };
      setExpandedSteps(newSteps);
      await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
    
    },[expandedSteps]);

    return (
<View style={styles.stepsContainer(hasChildren)}>

      <TouchableOpacity onPress={() => toggleStep(stepId)} disabled={!hasChildren}>
        <View pointerEvents={route?.params?.jobStatus === 'Completed' ? 'none' : 'auto'}>
          <WorkFlowSteps
            stepId={stepId}
            handleCheckbox={handleCheckbox}
            navigation={navigation}
            route={route}
            sono={sono}
            completeStepLevel={completeStepLevel}
            completeworkflowLevel={completeworkflowLevel}
          />
        </View>
      </TouchableOpacity>

      {hasChildren && (
        <View style={styles.flexContainer}>
          <FlatList
            data={childrenIds}
            keyExtractor={id => id}
            renderItem={({ item: childId }) => (
              <View style={styles.ChildrenStepsContainer}>
                <WorkFlowSteps
                  stepId={childId}
                  handleCheckbox={handleCheckbox}
                  navigation={navigation}
                  route={route}
                  sono={sono}
                  completeStepLevel={backwardworkflowfun}
                />
                <View style={WorkFlowStyles.labelGap} />
              </View>
            )}
            scrollEnabled={false}
          />
        </View>
      )}
        </View>
    );
}

export default React.memo(SectionStepRenderItems);


const styles = StyleSheet.create({
    flexContainer: { flex: 1 },
    ChildrenStepsContainer: {
        width: '100%',
    },
    stepsContainer: (hasChildren) => ({
        flex: 1,
        paddingHorizontal: Platform.OS === 'ios' ? 3 : 2,
        borderWidth: hasChildren ? 3 : 0,
        borderColor: hasChildren ? '#d9d9d9' : '',
        borderRadius: 10,
        marginVertical: 2,
        marginHorizontal: 4,
    }),
});

import { View, TouchableOpacity, FlatList, Platform, StyleSheet } from "react-native";
import React, { useCallback, useMemo } from 'react'
import WorkFlowSteps from "../../WorkFlowSteps";
import { saveUserInLocalStorageAsync } from "../../../../services/LocalStorage";
import { useTabData } from "../../../../navigation/CreateTopTabContext/TabDataContext";
import { WorkFlowStyles } from "../../WorkFlowStyles";

const RecursiveStep = React.memo(
  ({
    node,
    completeStepLevel,
    handleCheckbox,
    navigation,
    route,
    sono,
    completeworkflowLevel,
    backwardworkflowfun,
  }) => {
    const { expandedSteps, setExpandedSteps } = useTabData();
    const hasChildren = node.children?.length > 0;

    const toggleStep = useCallback(async () => {
      const newState = {
        ...expandedSteps,
        [node.id]: !expandedSteps[node.id],
      };
      setExpandedSteps(newState);
      await saveUserInLocalStorageAsync(newState, "expandedSteps");
    }, [expandedSteps, setExpandedSteps]);
    return (
      <View style={styles.stepsContainer(hasChildren)}>
        {/* Parent row */}
        <TouchableOpacity onPress={toggleStep} disabled={!hasChildren}>
          <View
            pointerEvents={
              route?.params?.jobStatus === "Completed" ? "none" : "auto"
            }
            key={node?.id}
          >
            <WorkFlowSteps
              stepId={node.id}
              handleCheckbox={handleCheckbox}
              navigation={navigation}
              route={route}
              sono={sono}
              completeStepLevel={completeStepLevel}
              completeworkflowLevel={completeworkflowLevel}
            />
          </View>
        </TouchableOpacity>

        {/* Children */}
        {hasChildren && expandedSteps[node.id] && (
          <View style={styles.flexContainer}>
            {node.children.map((child) => (
              <View style={styles.ChildrenStepsContainer} key={child.id}>
                <RecursiveStep
                  node={child}
                  completeStepLevel={backwardworkflowfun}
                  handleCheckbox={handleCheckbox}
                  navigation={navigation}
                  route={route}
                  sono={sono}
                  completeworkflowLevel={completeworkflowLevel}
                  backwardworkflowfun={backwardworkflowfun}
                />
                <View style={WorkFlowStyles.labelGap} />
              </View>
            ))}
          </View>
        )}
      </View>
    );
  }
);


export default RecursiveStep;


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

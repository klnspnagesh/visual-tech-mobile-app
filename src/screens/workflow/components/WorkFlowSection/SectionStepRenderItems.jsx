import { View, Pressable, Platform, StyleSheet, Keyboard } from "react-native";
import React from 'react'
import WorkFlowSteps from "../../WorkFlowSteps";
import { WorkFlowStyles } from "../../WorkFlowStyles";
import useWorkflowUIStore from "../../WorkflowStore/stores/WorkflowUIStore";
import useWorkflowDataStore from "../../WorkflowStore/stores/WorkflowDataStore";
import { useWorkflowContext } from "../../WorkflowContext";


const RecursiveStep = React.memo(
  ({
    node,
    navigation,
    route,
    sono,
    assignmentId,
    jobStatus,
  }) => {
    const hasChildren = node.children?.length > 0;
    const expanded = useWorkflowUIStore(state => state.expandedSteps[node.id]);
    const toggleStep = useWorkflowUIStore(state => state.toggleStep);
    const { focusedInputStepId } = useWorkflowContext();

    const step = useWorkflowDataStore(state => state.stepsById[node.id]);
    const remainingView = useWorkflowUIStore(
      state => !!state.remainingViewWorkflowIds[step?.work_order_workflow_id]
    );
    if (remainingView && step?.step_complete === 1) {
      return null;
    }

    return (
      <View style={styles.stepsContainer(hasChildren)}>
        {/* Parent row */}
        <Pressable onPress={() => {
          if (focusedInputStepId.current === String(node.id)) {
            Keyboard.dismiss();
            return;
          }
          toggleStep(node.id);
        }}>
          <View
            pointerEvents={
              jobStatus === "Completed" ? "none" : "auto"
            }
          >
            <WorkFlowSteps
              stepId={node.id}
              navigation={navigation}
              route={route}
              sono={sono}
              assignmentId={assignmentId}
            />
          </View>
        </Pressable>

        {/* Children */}
        {hasChildren && expanded && (
          <View style={styles.flexContainer}>
            {node.children.map((child) => (
              <View style={styles.ChildrenStepsContainer} key={child.id}>
                <RecursiveStep
                  node={child}
                  navigation={navigation}
                  route={route}
                  sono={sono}
                  assignmentId={assignmentId}
                  jobStatus={jobStatus}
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

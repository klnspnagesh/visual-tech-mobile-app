import { View, TouchableOpacity, FlatList, Platform, StyleSheet } from "react-native";
import React, { useCallback, useMemo } from 'react'
import WorkFlowSteps from "../../WorkFlowSteps";
import { saveUserInLocalStorageAsync } from "../../../../services/LocalStorage";
import { useTabData } from "../../../../navigation/CreateTopTabContext/TabDataContext";
import { ContentTypes } from "../../../../utils/constants";
import ChildrenStepRenderItem from "./ChildrenStepRenderItem";

const SectionStepRenderItems = ({
    item,
    section,
    completeStepLevel,
    handleCheckbox,
    navigation,
    replaceWorkflowStep,
    route,
    sono,
    completeworkflowLevel,
    hasChildren,
    backwardworkflowfun
}) => {

    const { expandedSteps, setExpandedSteps } = useTabData();

    const containerStyle = useMemo(
      () => styles.stepsContainer(item.type),
      [item.type]
    );

    const toggleStep =  useCallback(async(workorder_step_id) => {
    
      const newSteps = {
        ...expandedSteps,
        [workorder_step_id]: !expandedSteps[workorder_step_id],
      };
      setExpandedSteps(newSteps);
      await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
    
    },[expandedSteps]);

    return (
        <View style={containerStyle}>

            <TouchableOpacity
                onPress={() => toggleStep(item?.workorder_step_id)}
                disabled={!hasChildren}>
                <View
                    style={styles.flexContainer}
                    pointerEvents={route?.params?.jobStatus === 'Completed' ? 'none' : 'auto'}
                >
                    <WorkFlowSteps
                        completeStepLevel={completeStepLevel}
                        handleCheckbox={handleCheckbox}
                        item={item}
                        navigation={navigation}
                        replaceWorkflowStep={replaceWorkflowStep}
                        route={route}
                        sono={sono}
                        selectedSection={section}
                        completeworkflowLevel={completeworkflowLevel}
                    />
                </View>
            </TouchableOpacity>
            {hasChildren && expandedSteps[item?.workorder_step_id] && (
                <View style={styles.flexContainer}>
                    <FlatList
                        data={item.children}
                        renderItem={({ item: childItem }) => (
                            <ChildrenStepRenderItem
                                childItem={childItem}
                                section={section}
                                navigation={navigation}
                                route={route}
                                sono={sono}
                                replaceWorkflowStep={replaceWorkflowStep}
                                handleCheckbox={handleCheckbox}
                                completeStepLevel={backwardworkflowfun}
                                completeworkflowLevel={completeworkflowLevel}
                            />
                        )}
                        keyExtractor={child => child?.line_number?.toString()}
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
    stepsContainer: (type) => ({
        flex: 1,
        paddingHorizontal: Platform.OS === 'ios' ? 3 : 2,
        borderWidth: type === ContentTypes.CREATESERIES ? 3 : 0,
        borderColor: type === ContentTypes.CREATESERIES ? '#d9d9d9' : '',
        borderRadius: 10,
        marginVertical: 2,
        marginHorizontal: 4,
    }),
});

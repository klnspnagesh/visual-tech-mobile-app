import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
import WorkFlowSteps from '../../WorkFlowSteps'
import { WorkFlowStyles } from '../../WorkFlowStyles'

const ChildrenStepRenderItem = ({
  childItem,
  section,
  navigation,
  route,
  sono,
  replaceWorkflowStep,
  handleCheckbox,
  completeworkflowLevel,
  completeStepLevel
}) => {
  return (
  <View
    pointerEvents={route?.params?.jobStatus === 'Completed' ? 'none' : 'auto'}
    style={styles.ChildrenStepsContainer}
  >
    <WorkFlowSteps
      completeStepLevel={completeStepLevel}
      handleCheckbox={handleCheckbox}
      item={childItem}
      navigation={navigation}
      replaceWorkflowStep={replaceWorkflowStep}
      route={route}
      sono={sono}
      selectedSection={section}
      completeworkflowLevel={completeworkflowLevel}
    />
    <View style={WorkFlowStyles.labelGap} />
  </View>
  )
}

export default React.memo(ChildrenStepRenderItem);

const styles = StyleSheet.create({
  ChildrenStepsContainer:{
    width: '100%',
  },
})
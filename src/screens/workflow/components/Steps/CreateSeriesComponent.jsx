import { View, Text, StyleSheet } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes } from '../../../../utils/constants'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import MenuIcon from '../../../../assets/Images/menu.svg';
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository'
import { itemValidation } from '../utils/workflowStepUtils'
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal'
import useWorkflowStore from '../../WorkflowStore/stores/workflowStore'
import { getNonCompletedWorkflowStepLevelForCheck } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes'
import RequiredStepsExistModal from '../../WorkFlowModals/RequiredStepsExistModal'

const CreateSeriesComponent = ({item, route, sono,navigation,completeStepLevel,
                                               }) => {
  const [workflowStepType, setWorkflowStepType] = useState([]);
  const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] =
    React.useState(false);
  const [allStepsChecked, setAllStepsChecked] = React.useState(false);
  const [getIsReqWWID, setIsReqWWID] = React.useState(null);
  const [requiredCountWorkflow, setRequiredCountWorkflow] =
    React.useState(null);
  const [isAllRequiredStepsAreDone, setIsAllRequiredStepsAreDone] = React.useState(false);
  const [isAllNonRequiredStepsAreDone, setIsAllNonRequiredStepsAreDone] =
    React.useState(false);

  const loadSeriesChildren = useWorkflowStore(state => state.loadSeriesChildren);


  const checkIfAllChildCompleteDone = async (step) => {
    try {
      const seriesSteps = await getNonCompletedWorkflowStepLevelForCheck(step, false, sono);
      if (!Array.isArray(seriesSteps) || seriesSteps.length === 0) {
        setWorkflowStepType([]);
        return;
      }
      const requiredIncomplete = seriesSteps.filter(
        item => item.step_required && (!item.step_complete || item.step_complete === 0)
      );
      const requiredCount = requiredIncomplete.length;
      setRequiredCountWorkflow(requiredCount ?? 0);
      setIsAllRequiredStepsAreDone(requiredCount === 0);
      if (requiredCount === 0) {
        const nonRequiredSteps = seriesSteps.filter(item => !item.step_required && (item.step_complete !== 1));
        setWorkflowStepType(nonRequiredSteps);
      } else {
        setWorkflowStepType(requiredIncomplete);
      }

      const isAllChildStepsComplete = seriesSteps.every(step => step.step_complete === 1);
      return isAllChildStepsComplete;
    } catch (error) {
      console.error('Error checking child step completion:', error);
      return false;
    }
  };


  const viewRemainingOpenSteps = React.useCallback(
    async (val, id, type, val2) => {
      if (type === 'children') {
        loadSeriesChildren(
          sono,
          id.workorder_step_id, // parent step ID
          id.work_order_workflow_id, // workflow ID
          id.series_number, // series number
          !val, // required only?
        );
      }

    },
    []
  );


  const handleCheckbox = useCallback(async (item) => {

    const isStepComplete = item.step_complete === 1;
    if (
      !isStepComplete
        ? item.childrenIds?.length > 0 &&
        !(await checkIfAllChildCompleteDone(item))
        : false
    ) {

      await checkForRemainingSteps(item);
    }
  }, [])

  const checkForRemainingSteps = async (item) => {
    try {
      setRequiredStepExistModalVisible(true);

      const checkStep = {
        work_order_workflow_id: item?.work_order_workflow_id,
        workorder_step_id: item?.workorder_step_id,
        series_number: item?.series_number,
      };

      setAllStepsChecked(true);
      setIsReqWWID(checkStep);
    } catch (e) {
    }
  };

  const resetReqStepModal = () => {
    setRequiredStepExistModalVisible(false);
    setIsAllRequiredStepsAreDone(false);
    setIsAllNonRequiredStepsAreDone(false);
    setIsReqWWID(null);
    setRequiredCountWorkflow(null);
    setAllStepsChecked(false);
    setWorkflowStepType([]);
  };

   return (
              <View>
                <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
                  <View style={WorkFlowStyles.mainItemView}>
                    <View style={WorkflowLatestStyles.ImageNameView}>
                      <View style={WorkFlowStyles.titleSubView}>
                        <View>
                          <MenuIcon
                            width={30}
                            height={30}
                            style={styles.ml3}
                          />
                        </View>
                   
                          <RenderStepNameView
                      item={item}
                    />
                      
                      </View>
  
                      <View style={WorkFlowStyles.stepsIconsContainer}>
                        <RenderAttachmentIconButton
                        item={item}
                      />
                          <RenderNoteIconButton
                              item={item}
                              
                          />    
                    <CheckMarakIconComponent
                        item={item}
                        handleCheckbox={handleCheckbox}
                    />
                      </View>
                    </View>
                  </View>
  
                   <StepInstruction item={item}/>

         <RenderNoteComponent
           completeStepLevel={completeStepLevel}
           item={item}
           route={route}
           sono={sono}
         />

         <RenderWorkFlowAttachments
           navigation={navigation}
           route={route}
           sono={sono}
           completeStepLevel={completeStepLevel}
           item={item}
         />

                </View>

       {RequiredStepExistModalVisible &&
         requiredCountWorkflow !== null &&
         Array.isArray(workflowStepType) &&
         workflowStepType.length > 0 && (
           <RequiredStepsExistModal
             onClose={resetReqStepModal}
             onVisible={RequiredStepExistModalVisible}
             viewRemaingOpenStepsFun={viewRemainingOpenSteps}
            //  forciblyCompletes={forciblyCompletes}
             isAllRequiredStepsAreDone={isAllRequiredStepsAreDone}
             isAllNonRequiredStepsAreDone={isAllNonRequiredStepsAreDone}
             getIsReqWWID={getIsReqWWID}
             requiredCountWorkflow={requiredCountWorkflow}
             allStepsChecked={allStepsChecked}
             workflowStepType={workflowStepType}
           />
         )}
              </View>
            )
}

export default React.memo(CreateSeriesComponent)

const styles = StyleSheet.create({
       ml3: { marginLeft: 3 }, 
})
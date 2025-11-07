import { View, Text } from 'react-native'
import React from 'react'
import { ContentTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import StatusListIcon from '../../../../assets/Images/StatusList.svg';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import { useFontSize } from '../../../../components/FontSizeContext';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RadioFormComponent from './RadioFormComponent';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';

const MultipleChoiceComponent = ({item,handleCheckbox,completeStepLevel, it, sono,
    route,navigation,replaceWorkflowStep
}) => {
    const { fontSize } = useFontSize()
 return (
            <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <StatusListIcon width={30} height={30} />
                   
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

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>


              
              <RadioFormComponent
                isMultiForm={true}
                item={item}
                completeStepLevel={completeStepLevel}
                it={it}
                sono={sono}

              />
              
            <RenderNoteComponent
                        completeStepLevel={completeStepLevel}
                it={it}
                item={item}
                replaceWorkflowStep={replaceWorkflowStep}
                route={route}
                sono={sono}
                        />
        
            
              <RenderWorkFlowAttachments
                       navigation={navigation}
                                          route={route}
                                          sono={sono}                                                                       
                                          completeStepLevel={completeStepLevel}
                                          it={it}
                                          item={item}
                                          replaceWorkflowStep={replaceWorkflowStep}
             
                         />
 
              
            </View>
          )
}

export default React.memo(MultipleChoiceComponent)
import React from 'react';
import { View, Text, } from 'react-native';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import RenderStepNameView from './RenderStepNameView';
import { ContentTypes } from '../../../../utils/constants';
import YesNofill from '../../../../assets/Images/YesNofill';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import { useFontSize } from '../../../../components/FontSizeContext';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import RadioFormComponent from './RadioFormComponent';
import RenderNoteComponent from './RenderNoteComponent';

const YesNoSelectionComponent = ({ item, replaceWorkflowStep, handleCheckbox,

    navigation,
    route,
    sono,
    completeStepLevel,
    it,
})=>{
        const {fontSize} = useFontSize();


        
  return (
          <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <YesNofill width={30} height={30} />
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
                isMultiForm={false}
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

export default React.memo(YesNoSelectionComponent);
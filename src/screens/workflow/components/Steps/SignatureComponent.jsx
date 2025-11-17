import { View, Text } from 'react-native'
import React from 'react'
import { ContentTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import SignatureIcon from '../../../../assets/Images/SignatureStep.svg';
import RenderStepNameView from './RenderStepNameView';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import ViewFormButtonComponent from './ViewFormButtonComponent';
import { useFontSize } from '../../../../components/FontSizeContext';

const SignatureComponent = ({ item, handleCheckbox,
  route, sono, navigation,
 completeStepLevel, replaceWorkflowStep, it, completeworkflowLevel
}) => {
  const { fontSize } = useFontSize();
  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <View style={WorkFlowStyles.mainItemView}>
        <View style={WorkflowLatestStyles.ImageNameView}>
          <View style={WorkFlowStyles.titleSubView}>

            <SignatureIcon width={30} height={30} />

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

      <StepInstruction item={item} />



      <View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Content :
        </Text>
      </View>

      <ViewFormButtonComponent
        interfacenumber={route?.params?.interfacenumber}
        navigation={navigation}
        item={item}
        it={it}
        sono={sono}
        completeStepLevel={completeStepLevel}
        replaceWorkflowStep={replaceWorkflowStep}
        isCompleteFormComponent={false}
        completeworkflowLevel={completeworkflowLevel}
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

export default React.memo(SignatureComponent)
import { View } from 'react-native'
import React from 'react'
import { ContentTypes } from '../../../../utils/constants'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { IconNames, IconSizes, increaseIconSize } from '../../../../utils/Values'
import Icon from 'react-native-vector-icons/Ionicons';
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import { useFontSize } from '../../../../components/FontSizeContext'

const CheckBoxTypeComponent = ({ item, handleCheckbox, route, sono, navigation,
  completeStepLevel, it, replaceWorkflowStep
}) => {
  const { iconSize } = useFontSize();
  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <View style={WorkFlowStyles.mainItemView}>
        <View style={WorkflowLatestStyles.ImageNameView}>
          <View style={WorkFlowStyles.titleSubView}>
            <Icon
              name={IconNames.CHECKMARK}
              size={increaseIconSize(IconSizes.LARGE, iconSize)}
              style={WorkFlowStyles.titleAttachCheckImgView(iconSize)}
            />

            <RenderStepNameView item={item} />

          </View>

          <View style={WorkFlowStyles.stepsIconsContainer}>
            <RenderAttachmentIconButton item={item} />
            <RenderNoteIconButton item={item}  />
            <CheckMarakIconComponent
              item={item}
              handleCheckbox={handleCheckbox}

            />
          </View>
        </View>
      </View>

      <StepInstruction item={item} />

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
        replaceWorkflowStep={item}
      />



    </View>
  )
}

export default React.memo(CheckBoxTypeComponent)
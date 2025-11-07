import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { ContentTypes } from '../../../../utils/constants'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import AttachContentIcon from '../../../../assets/Images/AttachContent.svg';
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
const ContentTypeComponent = ({ item, handleCheckbox, sono, route, navigation,completeStepLevel,replaceWorkflowStep, it
}) => {
    return (<View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
        <View style={WorkFlowStyles.mainItemView}>
            <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                    <AttachContentIcon
                        width={30}
                        height={30}
                        style={styles.marginTop5}
                    />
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
                        handleCheckbox={handleCheckbox}
                        item={item}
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
                                          replaceWorkflowStep={replaceWorkflowStep}


        />



    </View>)
}

export default React.memo(ContentTypeComponent)


const styles = StyleSheet.create({
    marginTop5: { marginTop: 5 },
})
import { View, Text, TouchableOpacity, ActivityIndicator, Keyboard, StyleSheet } from 'react-native'
import React from 'react'
import { ContentTypes } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import FormIcon from '../../../../assets/Images/Form.svg';
import RenderStepNameView from './RenderStepNameView';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import Colors from '../../../../utils/Colors';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import { useFontSize } from '../../../../components/FontSizeContext';
import ViewFormButtonComponent from './ViewFormButtonComponent';

const CompleteFormComponent = ({ item, handleCheckbox, replaceWorkflowStep, route, sono,
    navigation, completeStepLevel, it
}) => {
    const { fontSize } = useFontSize();

    return (
        <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
            <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
                        <TouchableOpacity>
                            <FormIcon width={30} height={30} />
                        </TouchableOpacity>

                        <RenderStepNameView item={item} />

                    </View>

                    <View style={WorkFlowStyles.stepsIconsContainer}>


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
                    
                    item={item}
                    it={it}
                    sono={sono}
                    completeStepLevel={completeStepLevel}
                    replaceWorkflowStep={replaceWorkflowStep}
                    isCompleteFormComponent={true}
                    interfacenumber={route?.params?.interfacenumber}
                    navigation={navigation}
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

export default React.memo(CompleteFormComponent)

const styles = StyleSheet.create({
    signatureLoadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
        // marginBottom: 3,
    }, singnatureLoadingInnerView: {
        flex: 1,
        height: 30,
        width: 100,
        backgroundColor: '#E9EBEC',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
    },
    viewFormBtnContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,

    },
    viewFormBtnContainerInnerView: {
        flex: 1,
        flexDirection: 'row',
        height: 30,
        width: 120,
        backgroundColor: Colors.bgColor,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
        borderColor: Colors.gray4,
        borderWidth: 1,
        // marginBottom: 4,
    },
    viewFormTxt: {
        color: 'black',
        letterSpacing: 0.5,
        fontSize: 14,
    },
    eyeIcon: { marginLeft: 5, alignSelf: 'center' },
})
import { View, Text, Image } from 'react-native'
import React from 'react'
import { ContentTypes } from '../../../../utils/constants'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { useFontSize } from '../../../../components/FontSizeContext'
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'

const TableComponent = ({item, handleCheckbox,navigation,route,sono,completeStepLevel,replaceWorkflowStep }) => {
      const { fontSize, iconSize } = useFontSize()
  return (
               <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
                <View style={WorkFlowStyles.mainItemView}>
                  <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
                      <Image
                        source={require('../../../../assets/Images/Table_light.png')}
                        style={WorkFlowStyles.titleAttachImgView(iconSize)}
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
                
  
           
                 
                         <RenderWorkFlowAttachments
                                   navigation={navigation}
                                          route={route}
                                          sono={sono}                                                                         
                                          completeStepLevel={completeStepLevel}
                                          it={it}
                                          item={item}
                                          replaceWorkflowStep={replaceWorkflowStep}
                    
                    
                                />
            
                <RenderNotesSection/>
              </View>
            )
}

export default React.memo(TableComponent)
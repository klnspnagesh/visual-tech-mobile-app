import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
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

const CreateSeriesComponent = ({item,handleCheckbox, route, sono,navigation,
                                               completeStepLevel,
                                               }) => {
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
              </View>
            )
}

export default React.memo(CreateSeriesComponent)

const styles = StyleSheet.create({
       ml3: { marginLeft: 3 }, 
})
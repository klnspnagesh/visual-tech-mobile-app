import React, { useMemo, useRef, useState } from 'react';
import { View, Text, FlatList, SectionList, TouchableOpacity, } from 'react-native';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import RenderStepNameView from './RenderStepNameView';
import { ContentTypes, yesornodummydata } from '../../../../utils/constants';
import YesNofill from '../../../../assets/Images/YesNofill';
import RenderAttachmentIconButton from './RenderAttachmentIconButton';
import RenderNoteIconButton from './RenderNoteIconButton';
import { useFontSize } from '../../../../components/FontSizeContext';
import CheckMarakIconComponent from './CheckMarakIconComponent';
import StepInstruction from './StepInstruction';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import RadioFormComponent from './RadioFormComponent';
import RenderNoteComponent from './RenderNoteComponent';
import WorkFlowSteps from '../../WorkFlowSteps';
import Colors from '../../../../utils/Colors';

const YesNoSelectionComponent = ({ item, replaceWorkflowStep, handleCheckbox,

    navigation,
    route,
    sono,
    completeStepLevel,
    it,
})=>{
  const [collapsed, setCollapsed] = useState(false);
  const {fontSize} = useFontSize();

  // if(!item?.name?.includes('Child Step')){
  //   console.log('hiiiiiiiiiiiii')
  //   item = yesornodummydata
  // }

  const hasChildren = Array.isArray(item?.children) && item.children.length > 0 && item?.name?.includes('Child Step');


  const getReadableRandomColor = () => {
    const hue = Math.floor(Math.random() * 360);     // full color wheel
    const saturation = Math.floor(40 + Math.random() * 60); // 40–100%
    const lightness = Math.floor(30 + Math.random() * 50);  // 30–80%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  };

  const onHeaderPress = () => {
    if (item?.children?.length > 0) setCollapsed(prev => !prev);
    // else you could trigger other behavior for header press here
  };

  const renderChildStep = ({ item: child, index }) => (
    <View key={child?.workorder_step_id || index} style={{ marginBottom: 8 }}>
      <WorkFlowSteps
        item={child}
        selectedSection={it}
        handleCheckbox={handleCheckbox}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        replaceWorkflowStep={replaceWorkflowStep}
      />
    </View>
  );

  const sections = useMemo(() =>
    [{ title: item?.name || 'Child Steps', data: item?.children || [] }],
    [item]
  );

  const colorRef = useRef(getReadableRandomColor());
  const borderColor = hasChildren ? colorRef.current : Colors.TXTINPT;
        
  return (
          <View style={[
            item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView,
            // {borderColor: borderColor}
            ]}>
              <TouchableOpacity
              // activeOpacity={0.8}
              onPress={onHeaderPress}
              disabled={item?.children?.length <= 0}
              >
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
              </TouchableOpacity>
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

      
      {/* Collapsible children: only render SectionList if not collapsed */}
      {!collapsed && item?.children?.length > 0 && (
        <SectionList
          sections={sections}
          keyExtractor={(child, index) =>
            (child?.workorder_step_id && child.workorder_step_id.toString()) ||
            index.toString()
          }
          renderItem={renderChildStep}
          scrollEnabled={false}
          contentContainerStyle={{ paddingTop: 4 }}
        />
      )}

             
            </View>
            )
}

export default React.memo(YesNoSelectionComponent);
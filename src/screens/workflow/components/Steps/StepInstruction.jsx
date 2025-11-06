import { View, Text } from 'react-native'
import React, { useEffect } from 'react'
import { useFontSize } from '../../../../components/FontSizeContext';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { EventRegister } from 'react-native-event-listeners';

const StepInstruction = ({item}) => {
    const {fontSize} = useFontSize()
    const [showInstructions, setShowInstructions] = React.useState(false);

    useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'SHOW_INSTUCTIONS',
      (value) => {
        if(item?.step_instructions) {
          setShowInstructions(value);
        }
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, []);
   if (!item?.step_instructions || !showInstructions ) return null;
    return (
      <View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Instructions:
        </Text>
        <Text style={WorkflowLatestStyles.descTxt(fontSize)}>
          {item?.step_instructions}
        </Text>
      </View>
    );
}

export default React.memo(StepInstruction)
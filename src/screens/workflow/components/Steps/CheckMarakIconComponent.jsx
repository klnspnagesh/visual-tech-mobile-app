import React from 'react';
import { View, TouchableOpacity, InteractionManager } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { IconNames, IconSizes, increaseIconSize } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';

const CheckMarakIconComponent = ({item, handleCheckbox, section}) => {
    const isComplete = item?.step_complete === 1;
    // const [check, setCheck] = useState(isComplete)
     const {  iconSize } = useFontSize()
     const checkBoxHandler = () => {
        InteractionManager.runAfterInteractions(()=>{
          handleCheckbox(item, section)
        })
     }
    return (
      <View style={WorkFlowStyles.checkmarkView}>
        <TouchableOpacity
          onPress={checkBoxHandler}
          activeOpacity={0.8}>
          <Icon
            name={isComplete ? IconNames.CHECKMARK : IconNames.STOP}
            size={increaseIconSize(IconSizes.SMALL, iconSize)}
            style={WorkFlowStyles.checkMark}
            color={isComplete ? undefined : Colors.white}
          />
        </TouchableOpacity>
      </View>
    );
  };

  export default React.memo(CheckMarakIconComponent);
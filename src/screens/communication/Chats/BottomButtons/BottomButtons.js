import {View} from 'react-native';
import React from 'react';
import {BottomButtonsStyles} from './BottomButtonsStyles';
import CustomButton from '../../../../components/atoms/CustomButton';
import {BEGIN_CHAT, CANCEL} from '../../../../utils/constants';

const BottomButtons = ({cancelButtonFun, beginChatFun, addMemembers}) => {
  return (
    <View style={BottomButtonsStyles.container}>
      <CustomButton
        btnStyle={BottomButtonsStyles.cancelbtnStyle(addMemembers)}
        text={CANCEL}
        textStyle={BottomButtonsStyles.canceltextStyle}
        onClick={cancelButtonFun}
      />
      {addMemembers && (
        <CustomButton
          btnStyle={BottomButtonsStyles.beginChatbtnStyle}
          text={BEGIN_CHAT}
          textStyle={BottomButtonsStyles.beginChattextStyle}
          onClick={beginChatFun}
        />
      )}
    </View>
  );
};

export default BottomButtons;

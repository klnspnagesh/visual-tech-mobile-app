import {View} from 'react-native';
import React from 'react';
import {BottomButtonsStyles} from './BottomButtonsStyles';
import CustomButton from '../../../../components/atoms/CustomButton';
import {
  BEGIN_CALL,
  BEGIN_CHAT,
  CALL_TYPE,
  CANCEL,
} from '../../../../utils/constants';

const BottomButtons = ({cancelButtonFun, beginChatFun, addMemembers, type}) => {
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
          text={type === CALL_TYPE ? BEGIN_CALL : BEGIN_CHAT}
          textStyle={BottomButtonsStyles.beginChattextStyle}
          onClick={beginChatFun}
        />
      )}
    </View>
  );
};

export default BottomButtons;

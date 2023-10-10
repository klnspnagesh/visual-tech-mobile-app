import {View} from 'react-native';
import React from 'react';
import {BottomButtonsStyles} from './BottomButtonsStyles';
import CustomButton from '../../../../components/atoms/CustomButton';
import {
  BEGIN_CALL,
  BEGIN_CHAT,
  CANCEL,
  BEGIN_EMAIL,
  CANCEL,
} from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';

const BottomButtons = ({
  cancelButtonFun,
  beginChatFun,
  addMemembers,
  typeOfCommunication,
}) => {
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
          text={
            typeOfCommunication === Strings.CALL
              ? BEGIN_CALL
              : typeOfCommunication === Strings.CHAT
              ? BEGIN_CHAT
              : BEGIN_EMAIL
          }
          textStyle={BottomButtonsStyles.beginChattextStyle}
          onClick={beginChatFun}
        />
      )}
    </View>
  );
};

export default BottomButtons;

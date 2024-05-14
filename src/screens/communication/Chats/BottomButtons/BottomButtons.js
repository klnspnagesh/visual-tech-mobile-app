import {View} from 'react-native';
import React from 'react';
import {BottomButtonsStyles} from './BottomButtonsStyles';
import CustomButton from '../../../../components/atoms/CustomButton';
import {
  BEGIN_CALL,
  BEGIN_CHAT,
  CANCEL,
  BEGIN_EMAIL,
} from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import {useFontSize} from '../../../../components/FontSizeContext';

const BottomButtons = ({
  cancelButtonFun,
  beginChatFun,
  addMemembers,
  typeOfCommunication,
}) => {
  const {fontSize, iconSize} = useFontSize();

  return (
    <View style={BottomButtonsStyles.container}>
      <CustomButton
        btnStyle={BottomButtonsStyles.cancelbtnStyle(addMemembers)}
        text={CANCEL}
        textStyle={BottomButtonsStyles.canceltextStyle(fontSize)}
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
          textStyle={BottomButtonsStyles.beginChattextStyle(fontSize)}
          onClick={beginChatFun}
        />
      )}
    </View>
  );
};

export default BottomButtons;

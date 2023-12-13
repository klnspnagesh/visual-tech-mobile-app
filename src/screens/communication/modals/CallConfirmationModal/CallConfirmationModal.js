import {View, Modal} from 'react-native';
import React from 'react';
import {CallConfirmationModalStyle} from './CallConfirmationModalStyle';
import CustomText from '../../../../components/atoms/CustomText';
import CustomButton from '../../../../components/atoms/CustomButton';
import {COFIRMATION_COMMUNICATION_TYPE} from '../../../../utils/constants';

const VOICE_CALL = require('../../../../assets/Images/Call.png');
const VIDEO_CALL = require('../../../../assets/Images/videocam.png');

const CallConfirmationModal = ({Visible, closeModal, addTechnicianCallFun}) => {
  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        visible={Visible}
        onRequestClose={closeModal}>
        <View style={CallConfirmationModalStyle.container}>
          <View style={CallConfirmationModalStyle.modalView}>
            <View style={CallConfirmationModalStyle.confirmTextView}>
              <CustomText
                text={COFIRMATION_COMMUNICATION_TYPE}
                txtStyle={CallConfirmationModalStyle.confirmText}
              />
            </View>
            <View style={CallConfirmationModalStyle.callButtonsView}>
              <CustomButton
                text="Voice Call"
                btnStyle={CallConfirmationModalStyle.callButtons}
                textStyle={CallConfirmationModalStyle.callButtonText}
                imageUrl={VOICE_CALL}
                imageStyle={CallConfirmationModalStyle.callIcon}
                preffix={true}
              />
              <CustomButton
                text="Video Call"
                btnStyle={CallConfirmationModalStyle.callButtons}
                textStyle={CallConfirmationModalStyle.callButtonText}
                imageUrl={VIDEO_CALL}
                imageStyle={CallConfirmationModalStyle.callIcon}
                preffix={true}
                onClick={addTechnicianCallFun}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default CallConfirmationModal;

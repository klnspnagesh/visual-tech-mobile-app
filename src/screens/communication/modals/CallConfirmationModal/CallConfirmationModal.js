
import {View, Modal} from 'react-native';
import React from 'react';
import {CallConfirmationModalStyle} from './CallConfirmationModalStyle';
import CustomText from '../../../../components/atoms/CustomText';
import CustomButton from '../../../../components/atoms/CustomButton';
import {COFIRMATION_COMMUNICATION_TYPE} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {communication_test_ids} from '../../../../utils/AutomationTestId';
import Strings from '../../../../utils/Strings';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const VOICE_CALL = require('../../../../assets/Images/Call.png');
const VIDEO_CALL = require('../../../../assets/Images/videocam.png');

const CallConfirmationModal = ({Visible, closeModal, addTechnicianCallFun}) => {
  const {fontSize} = useFontSize();

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        visible={Visible}
        onRequestClose={closeModal}>
        <View style={CallConfirmationModalStyle.container}>
          <View style={CallConfirmationModalStyle.modalView}>
            <ModalHeader title={Strings.CALL} radius={8} />
            <View style={CallConfirmationModalStyle.confirmTextView}>
              <CustomText
                text={COFIRMATION_COMMUNICATION_TYPE}
                txtStyle={CallConfirmationModalStyle.confirmText(fontSize)}
              />
            </View>
            <View style={CallConfirmationModalStyle.callButtonsView}>
              <CustomButton
                text="Voice Call"
                btnStyle={CallConfirmationModalStyle.callButtons}
                textStyle={CallConfirmationModalStyle.callButtonText(fontSize)}
                imageUrl={VOICE_CALL}
                imageStyle={CallConfirmationModalStyle.callIcon}
                preffix={true}
                testID={communication_test_ids.call_confirmation_voice_call}
              />
              <CustomButton
                text="Video Call"
                btnStyle={CallConfirmationModalStyle.callButtons}
                textStyle={CallConfirmationModalStyle.callButtonText(fontSize)}
                imageUrl={VIDEO_CALL}
                imageStyle={CallConfirmationModalStyle.callIcon}
                preffix={true}
                onClick={addTechnicianCallFun}
                testID={communication_test_ids.call_confirmation_video_call}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default CallConfirmationModal;

// import {View, Modal, Text, StyleSheet} from 'react-native';
// import {View, Modal, StyleSheet} from 'react-native';
import {View, Modal} from 'react-native';
import React from 'react';
import {CallConfirmationModalStyle} from './CallConfirmationModalStyle';
import CustomText from '../../../../components/atoms/CustomText';
import CustomButton from '../../../../components/atoms/CustomButton';
import {COFIRMATION_COMMUNICATION_TYPE} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {communication_test_ids} from '../../../../utils/AutomationTestId';
// import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
// import {theme} from '../../../../theme';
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
            {/* <View style={styles.header}> */}
            {/*   <Text style={styles.headerText}>{Strings.CALL}</Text> */}
            {/* </View> */}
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

// Red header bar across the top of the card (CallConfirmationModalStyle.modalView
// has no padding, so no negative margins are needed).
// const styles = StyleSheet.create({
  // header: {
    // alignSelf: 'stretch',
    // marginBottom: 8,
    // paddingHorizontal: 12,
    // paddingVertical: 8,
    // // backgroundColor: Colors.modalHeaderBg,
    // borderTopLeftRadius: 8,
    // borderTopRightRadius: 8,
  // },
  // headerText: {
    // fontSize: theme.fontSize.lg,
    // fontWeight: 'bold',
    // // color: Colors.modalHeaderText,
  // },
// });

export default CallConfirmationModal;

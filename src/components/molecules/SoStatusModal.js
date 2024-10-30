import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import NoteDelete2Styles from '../../screens/notes/modals/NoteDeleteModalStyles';
import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import {Status, WINDOWWIDTH} from '../../utils/constants';
import {wostatusasync} from '../../services/WorkOrderService';
import {ModalPositions} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';

const SoStatusModal = ({handleNewStatusPush, ...props}) => {
  const {fontSize} = useFontSize();
  const handleNewStatus = async () => {
    const res = await wostatusasync(props.sono, Status.IN_PROGRESS);
    if (res?.success) {
      handleNewStatusPush(res);
    }
    props.props();
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <TouchableOpacity
        style={NoteDelete2Styles.mainView3}
        onPress={props.props}>
        <TouchableWithoutFeedback>
          <View style={NoteDelete2Styles.modalView3}>
            <View>
              <View>
                <View style={NoteDelete2Styles.textViewAlert}>
                  <CustomText
                    txtStyle={NoteDelete2Styles.ImageGallerytxt3(fontSize)}
                    text={Strings.STATUSALERT1}
                  />
                  <CustomText
                    txtStyle={NoteDelete2Styles.ImageGallerytxt3(fontSize)}
                    text={Strings.STATUSALERT2}
                  />
                  <CustomText
                    txtStyle={NoteDelete2Styles.ImageGallerytxt3(fontSize)}
                    text={Strings.STATUSALERT3}
                  />
                </View>
              </View>
            </View>

            <View
              style={{flexDirection: 'row', justifyContent: 'space-around'}}>
              <TouchableOpacity onPress={props.props}>
                <View style={NoteDelete2Styles.button1View}>
                  <Text style={NoteDelete2Styles.button1Text(fontSize)}>
                    No
                  </Text>
                </View>
              </TouchableOpacity>

              <View>
                <TouchableOpacity onPress={() => handleNewStatus()}>
                  <View style={NoteDelete2Styles.button2View}>
                    <Text style={NoteDelete2Styles.button2Text(fontSize)}>
                      Yes
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* <View style={NoteDelete2Styles.buttonsMainView}>
              <TouchableOpacity onPress={props.props}>
                <View style={NoteDelete2Styles.button1View}>
                  <Text style={NoteDelete2Styles.button1Text(fontSize)}>
                    No
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleNewStatus()}>
                <View style={NoteDelete2Styles.button2View}>
                  <Text style={NoteDelete2Styles.button2Text(fontSize)}>
                    Yes
                  </Text>
                </View>
              </TouchableOpacity>
            </View> */}
          </View>
        </TouchableWithoutFeedback>
      </TouchableOpacity>
    </Modal>
  );
};

export default SoStatusModal;

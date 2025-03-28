import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import {ModalPositions} from '../../../utils/Values';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import CustomButton from '../../../components/atoms/CustomButton';
import Colors from '../../../utils/Colors';

const EquipmentDeleteModal = ({
  eqpDeletemodalVisible,
  HandleModalClose,
  HandleEquipdelete,
  DeleteItem,
}) => {
  const {fontSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={eqpDeletemodalVisible}>
        <TouchableOpacity
          onPress={HandleModalClose}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {Strings.DELETEDESC}
                  </Text>
                  <View>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      Equipment Type: {DeleteItem.equipment_type}
                    </Text>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      Model: {DeleteItem.model_number}
                    </Text>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      Serial: {DeleteItem.serial_number}
                      <Text style={{color: Colors.black}}> ?</Text>
                    </Text>
                  </View>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text={Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={HandleEquipdelete}
                      imageUrl={require('../../../assets/Images/trash.png')}
                      imageStyle={ErrorModalStyles.deleteimageStyle(20)}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={() => HandleModalClose()}
                      imageUrl={require('../../../assets/Images/AddMain.png')}
                      imageStyle={ErrorModalStyles.cancelimageStyle(20)}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default EquipmentDeleteModal;

const ErrorModalStyles = StyleSheet.create({
  deleteimageStyle: size => ({
    height: size,
    width: size,
    resizeMode: 'contain',
  }),
  cancelimageStyle: size => ({
    height: size,
    width: size,
    resizeMode: 'contain',
    transform: [{rotate: '45deg'}],
  }),
});

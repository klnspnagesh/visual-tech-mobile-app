import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
} from 'react-native';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Colors from '../../../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AttachmentDimensions,
  FlexProps,
  FontsFamily,
  FontsValues,
  IconNames,
  JustifyContentProps,
  ModalPositions,
} from '../../../../utils/Values';
import {ErrorMsgModalStyles} from '../../../workflow/WorkFlowModals/ErrorMsgModalStyles';

const TagNameModal = ({
  handleTagNameModal,
  handleTagNameCloseModal,
  tagfullname,
}) => {
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleTagNameCloseModal}>
        <TouchableOpacity
          onPress={handleTagNameModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.tagnamemodalView}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View>
                  <View style={styles.container}>
                    <Text style={styles.taginfoTxt}>{Strings.TAGINFO}</Text>
                    <TouchableOpacity onPress={handleTagNameModal}>
                      <View style={{marginRight: 14, marginTop: 5}}>
                        <Image
                          source={require('../../../../assets/Images/close.png')}
                          style={{height: 17, width: 16}}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.tagFullName}>
                    Name : {tagfullname.name}
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText}
                      onClick={handleTagNameModal}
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

export default TagNameModal;
const styles = StyleSheet.create({
  container: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  taginfoTxt: {
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingHorizontal: 19,
  },
  closeicon: {marginRight: 15, marginTop: 5, color: Colors.black3},
  tagFullName: {
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black3,
    paddingHorizontal: 19,
    marginTop: 10,
  },
});

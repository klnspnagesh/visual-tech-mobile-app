import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import CustomTextInput from '../../../components/molecules/CustomTextInput';
import CustomButton from '../../../components/atoms/CustomButton';
import { WorkFlowModalStyles } from './WorkFlowModalStyles';
import { ModalProperties } from '../../../utils/constants';

const AddNoteModal = ({handleAddNoteModal, handleNoteCloseModal}) => {
  return (
    <View>
      <Modal
        animationType={ModalProperties.ANIMATIONFADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleNoteCloseModal}>
        <TouchableOpacity
          onPress={handleAddNoteModal}
          style={WorkFlowModalStyles.modalfirstaddnote}>
          <View style={WorkFlowModalStyles.centeredViewaddnote}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.addnotemodalView}>
              <View style={WorkFlowModalStyles.addnotemodalView}>
                <View
                  style={WorkFlowModalStyles.txtView}>
                  <CustomText txtStyle={WorkFlowModalStyles.headertextaddnote} text={Strings.NEWNOTE} />
                  <TouchableOpacity onPress={handleAddNoteModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImgaddnote}
                    />
                  </TouchableOpacity>
                </View>
                <View
                  style={WorkFlowModalStyles.customTxtInptView}>
                  <CustomTextInput
                    style={WorkFlowModalStyles.customtxtnptTxt}
                    multiline
                    placeholder={Strings.ENTERTEXT}
                  />

                  <View style={WorkFlowModalStyles.addnotebuttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.addnotecustomButton2}
                      text={Strings.CANCEL}
                      imageUrl={require('../../../assets/Images/close.png')}
                      textStyle={WorkFlowModalStyles.addnotebuttonText2}
                      onClick={handleAddNoteModal}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonaddnote}
                      imageUrl={require('../../../assets/Images/save.png')}
                      text={Strings.SAVE}
                      textStyle={WorkFlowModalStyles.addnotebuttonText}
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

export default AddNoteModal;

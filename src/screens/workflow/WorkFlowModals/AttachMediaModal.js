import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Text,
} from 'react-native';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import CustomTextInput from '../../../components/molecules/CustomTextInput';
import CustomButton from '../../../components/atoms/CustomButton';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import { ModalPositions } from '../../../utils/Values';

const AttachMediaModal = ({
  handleAttachMediaModal,
  handleAttachMediaCloseModal,
}) => {
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleAttachMediaCloseModal}>
        <TouchableOpacity
          onPress={handleAttachMediaModal}
          style={WorkFlowModalStyles.modalfirstaddnote}>
          <View style={WorkFlowModalStyles.centeredViewaddnote}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.attachmediamodalView}>
              <View style={WorkFlowModalStyles.attachmediamodalView}>
                <View style={WorkFlowModalStyles.txtView}>
                  <CustomText
                    txtStyle={WorkFlowModalStyles.headertextaddnote}
                    text={Strings.ATTACHMEDIAANDNOTE}
                  />
                  <TouchableOpacity onPress={handleAttachMediaModal}>
                    <Image
                      source={require('../../../assets/Images/Close.png')}
                      style={WorkFlowModalStyles.closeImgaddnote}
                    />
                  </TouchableOpacity>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.photovideoattachIcon}>
                    <View style={WorkFlowModalStyles.photoVideoAttachView}>
                      <Image
                        source={require('../../../assets/Images/Camera.png')}
                        style={WorkFlowModalStyles.attachmediaIcons}
                      />
                      <Text style={WorkFlowModalStyles.photovideoattachTxt}>
                        {Strings.TAKEPHOTO}
                      </Text>
                    </View>
                    <View style={WorkFlowModalStyles.photoVideoAttachView}>
                      <Image
                        source={require('../../../assets/Images/DocFilled.png')}
                        style={WorkFlowModalStyles.attachmediaIcons}
                      />
                      <Text style={WorkFlowModalStyles.photovideoattachTxt}>
                        {Strings.ATTACHDOCUMENT}
                      </Text>
                    </View>
                    <View style={WorkFlowModalStyles.photoVideoAttachView}>
                      <Image
                        source={require('../../../assets/Images/VideoCam.png')}
                        style={WorkFlowModalStyles.attachmediacamIcons}
                      />
                      <Text style={WorkFlowModalStyles.recrdTxt}>
                        {Strings.RECORD}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={WorkFlowModalStyles.customTxtInptView}>
                  <CustomTextInput
                    style={WorkFlowModalStyles.customtxtnptTxt}
                    multiline
                    placeholder={Strings.ENTERTEXT}
                  />

                  <View style={WorkFlowModalStyles.addnotebuttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.addnotecustomButton2}
                      text={Strings.CANCEL}
                      imageUrl={require('../../../assets/Images/Close.png')}
                      textStyle={WorkFlowModalStyles.addnotebuttonText2}
                      onClick={handleAttachMediaModal}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonaddnote}
                      imageUrl={require('../../../assets/Images/Save.png')}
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

export default AttachMediaModal;

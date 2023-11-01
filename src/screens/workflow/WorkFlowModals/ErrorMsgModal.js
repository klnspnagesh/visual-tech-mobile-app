import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import {ErrorMsgModalStyles} from './ErrorMsgModalStyles';
import {AttachmentDimensions, ModalPositions} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
const ForwardImg = '../../../assets/Images/close.png';

const ErrorMsgModal = ({...props}) => {
  const reasonParts = props?.message?.reason?.split(',');
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <TouchableOpacity
          style={ErrorMsgModalStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={ErrorMsgModalStyles.modalView}>
                <View style={ErrorMsgModalStyles.ImageGalleryView}>
                  <View style={ErrorMsgModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={ErrorMsgModalStyles.ImageGallerytxt}
                      text={'Required fields are:'}
                    />
                  </View>

                  <TouchableOpacity onPress={props.props}>
                    <Image
                      source={require(ForwardImg)}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={ErrorMsgModalStyles.closeIcon}
                    />
                  </TouchableOpacity>
                </View>

                <View>
                  {reasonParts?.map((part, index) => (
                    <View key={index}>
                      <View style={[ErrorMsgModalStyles.prtText]}>
                        <Text style={[ErrorMsgModalStyles.custdescTxtStyle]}>
                          **
                          {part.trim() === 'allowNote'
                            ? 'Note Required'
                            : part.trim() === 'allowAttachment'
                            ? 'Attachment Required'
                            : ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                  {/* </Text> */}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default ErrorMsgModal;

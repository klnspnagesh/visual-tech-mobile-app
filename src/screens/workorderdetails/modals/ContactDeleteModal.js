import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet
} from 'react-native';


import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import { ModalPositions } from '../../../utils/Values';
import { WorkFlowModalStyles } from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { useFontSize } from '../../../components/FontSizeContext';

const ContactDeleteModal = ({
    isDeleteModal,
    closeModal,
    handleDeleteItem,
    deleteText,
    deleteProgress,
    deleteButtonText,
    deleteProgressButtonText,
}) => {
    const orientation = HandleModeChange();
    const { fontSize } = useFontSize();
    return (
        <Modal
            animationType={ModalPositions.FADE}
            supportedOrientations={['portrait', 'landscape']}
            transparent={true}
            propagateSwipe={true}
            visible={isDeleteModal}
        >
            <TouchableOpacity
                onPress={closeModal}
                style={WorkFlowModalStyles.modalfirst}
            >

                <View style={WorkFlowModalStyles.centeredView}>
                    <TouchableWithoutFeedback
                        style={WorkFlowModalStyles.pswdmodalView(orientation)}>
                        <View style={WorkFlowModalStyles.DelEqptmodalView(orientation)}>
                            <View style={WorkFlowModalStyles.completeWoView}>
                                <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                                    {deleteText}
                                </Text>
                            </View>
                            <View>
                                <View style={WorkFlowModalStyles.buttons}>
                                    <CustomButton
                                        btnStyle={WorkFlowModalStyles.customButtonEqpt(
                                            orientation,
                                        )}
                                        text={Strings.CANCEL}
                                        textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                                        onClick={closeModal}
                                        imageUrl={require('../../../assets/Images/AddMain.png')}
                                        imageStyle={ErrorModalStyles.cancelimageStyle(20)}
                                    />
                                    <CustomButton
                                        btnStyle={WorkFlowModalStyles.customButtonEqpt(
                                            orientation,
                                        )}
                                        text={deleteProgress ? deleteProgressButtonText : deleteButtonText}
                                        textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                                        onClick={handleDeleteItem}
                                        imageUrl={deleteProgress ? '' : require('../../../assets/Images/trash.png')}
                                        imageStyle={ErrorModalStyles.deleteimageStyle(20)}
                                    />
                                </View>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

export default ContactDeleteModal;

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
  ThumbView: { height: 65, width: 65, borderRadius: 35 },
});

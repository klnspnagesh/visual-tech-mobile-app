import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  StyleSheet,
  ActivityIndicator
} from 'react-native';


import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import { increaseIconSize, ModalPositions } from '../../../utils/Values';
import { WorkFlowModalStyles } from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { useFontSize } from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import DynamicButton from '../../../components/DynamicButton';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DeleteIcon from '../../../assets/Images/Delete.svg';

const ContactDeleteModal = ({
    isDeleteModal,
    closeModal,
    handleDeleteItem,
    deleteText,
    deleteProgress,
    deleteButtonText,
    deleteProgressButtonText,
     deleteCartLoader,
     setdeleteCartLoader
}) => {
    const orientation = HandleModeChange();
    const { fontSize,iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);

  const handleDeleteCartItem = () => {
  handleDeleteItem(); // parent controls loader
};
    return (
        <Modal
            animationType={ModalPositions.FADE}
            supportedOrientations={['portrait', 'landscape']}
            transparent={true}
            propagateSwipe={true}
            visible={isDeleteModal}
        >
            <Pressable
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

                                    <DynamicButton
                                        title={Strings.CANCEL}
                                        Icon={CloseMainIcon}
                                        btnSizeValue={iconSizeValue}
                                        onPress={closeModal}
                                        disabled={deleteCartLoader}
                                    />

                                     <DynamicButton
                                        title={"Delete"}
                                        Icon={DeleteIcon}
                                        btnSizeValue={iconSizeValue}
                                        onPress={handleDeleteCartItem}
                                        loading={deleteCartLoader}
                                    />

                                </View>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </Pressable>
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

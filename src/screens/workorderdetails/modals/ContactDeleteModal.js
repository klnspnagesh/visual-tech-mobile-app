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
import { ModalPositions } from '../../../utils/Values';
import { WorkFlowModalStyles } from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { useFontSize } from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import DynamicButton from '../../../components/DynamicButton';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import { reusable_component_test_ids } from '../../../utils/AutomationTestId';
import { theme } from '../../../theme';
import ModalHeader from '../../../components/molecules/ModalHeader';
import DynamicButtonGroup from '../../../components/molecules/DynamicButtonGroup';
import { useRenamedText } from '../../../Hooks/usePageNames';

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
    const { fontSize } = useFontSize();
    // The message shows the sponsor's page names ("delete the Part?" -> "delete the Item?").
    const rt = useRenamedText();
  const iconSizeValue = 22;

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
                testID={reusable_component_test_ids.contact_delete_modal_backdrop}
                accessible={true}
                accessibilityLabel={reusable_component_test_ids.contact_delete_modal_backdrop}
                onPress={closeModal}
                style={WorkFlowModalStyles.modalfirst}
            >

                <View style={WorkFlowModalStyles.centeredView}>
                    <TouchableWithoutFeedback
                        style={WorkFlowModalStyles.pswdmodalView(orientation)}>
                    
  
  <View style={WorkFlowModalStyles.DelEqptmodalView(orientation)}>
                            {/* <View style={ErrorModalStyles.header}> */}
                                {/* <Text style={ErrorModalStyles.headerText}> */}
                                    {/* {Strings.CONFIRM_DELETE} */}
                                {/* </Text> */}
                            {/* </View> */}
                            <ModalHeader title={Strings.CONFIRM_DELETE} radius={10} />
                            <View style={WorkFlowModalStyles.completeWoView}>
                                <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                                    {rt(deleteText)}
                                </Text>
                            </View>
                            <View>
                                <DynamicButtonGroup style={ErrorModalStyles.buttonRow}>

                                    <DynamicButton
                                        testID={reusable_component_test_ids.contact_delete_modal_cancel}
                                        accessible={true}
                                        accessibilityLabel={reusable_component_test_ids.contact_delete_modal_cancel}
                                        title={Strings.CANCEL}
                                        Icon={CloseMainIcon}
                                        btnSizeValue={iconSizeValue}
                                        onPress={closeModal}
                                        disabled={deleteCartLoader}
                                    />

                                     <DynamicButton
                                        testID={reusable_component_test_ids.contact_delete_modal_delete}
                                        accessible={true}
                                        accessibilityLabel={reusable_component_test_ids.contact_delete_modal_delete}
                                        title={"Delete"}
                                        Icon={DeleteIcon}
                                        btnSizeValue={iconSizeValue}
                                        onPress={handleDeleteCartItem}
                                        loading={deleteCartLoader}
                                    />

                                </DynamicButtonGroup>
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
  // Red header bar. The card (DelEqptmodalView) has no padding, so the bar
  // sits flush with its edges and only needs the card's top corner radius.
  header: {
    alignSelf: 'stretch',
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    // color: Colors.modalHeaderText,
  },
  buttonRow: {
    padding: 10,
  },
});

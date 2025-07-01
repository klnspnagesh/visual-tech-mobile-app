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
import { ModalPositions } from '../../../utils/Values';
import { WorkFlowModalStyles } from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Strings from '../../../utils/Strings';
import { useFontSize } from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import { HandleModeChange } from '../../../utils/OrientationChange';
import PropTypes from 'prop-types';
import { ADDEQUIPMENT, CREATEEQUIPMENT } from '../../../utils/constants';
import { SubNavigation } from '../../../navigation/SubNavigation';

const AddEquipmentModal = ({
    HandleModalClose,
    addEquipmentModal,
    route,
    navigation,
    pageName,
}) => {
    const { fontSize } = useFontSize();
    const orientation = HandleModeChange();
  const refreshnewEquipment = _equipement => {
    navigation.goBack();
  };
    return (console.log(route,'yrefdvhjshwgywfdhyvh'),
        <Modal
            animationType={ModalPositions.FADE}
            transparent={true}
            propagateSwipe={true}
            visible={addEquipmentModal}
        >
            <View style={WorkFlowModalStyles.modalfirst}>
                {/* Tappable background to close modal */}
                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    onPress={HandleModalClose}
                    activeOpacity={1}
                />

                <View style={WorkFlowModalStyles.centeredView}>
                    <TouchableWithoutFeedback>
                        <View style={WorkFlowModalStyles.AddEqptmodalView(orientation)}>
                            {/* Header */}
                            <View style={[styles.modalHeader, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                                {/* Invisible placeholder for balancing */}
                                {/* <View style={{ width: 18 }} /> */}

                                <Text style={WorkFlowModalStyles.modalHeaderText(fontSize)}>
                                    {Strings.ADD_EQUIPMENT_TITLE}
                                </Text>
                                
                                <TouchableOpacity
                                    onPress={HandleModalClose}
                                >
                                    <Image
                                        source={require('../../../assets/Images/Overlay_Close.png')}
                                        style={{
                                            height: 18,
                                            width: 18,
                                            resizeMode: 'contain',
                                        }}
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* Buttons */}
                            <View style={WorkFlowModalStyles.buttons}>
                                {/* Current Equipment Button */}
                                <TouchableOpacity
                                    style={WorkFlowModalStyles.customButtonEqpt(orientation)}
                                    activeOpacity={0.7}
                                    onPress={() =>
                                        SubNavigation({
                                            to: ADDEQUIPMENT,
                                            navigation: navigation,
                                            params: {
                                                sono: route?.params?.sono,
                                                jobStatus: route?.params?.jobStatus,
                                                custNo: route?.params?.custNo,
                                                customerName: route?.params?.customerName,
                                                interfacenumber: route?.params?.interfacenumber,
                                                customerDesc: route?.params?.customerDesc,
                                                work_order_workflow_id: 0,
                                                workorder_step_id: 0,
                                                pageName: 'workorder',
                                            },
                                        })
                                    }
                                >
                                    <Image
                                        source={require('../../../assets/Images/inkedEqpt.png')}
                                        style={styles.cancelimageStyle(20)}
                                    />
                                    <Text style={WorkFlowModalStyles.buttonText(fontSize)}>
                                        {Strings.CURRENT_EQUIPMENT}
                                    </Text>
                                </TouchableOpacity>

                                {/* Create New Button */}
                                <TouchableOpacity
                                    style={WorkFlowModalStyles.customButtonEqpt(orientation)}
                                    activeOpacity={0.7}
                                    onPress={() =>
                                        // SubNavigation({
                                        //     to: CREATEEQUIPMENT,
                                        //     navigation: navigation,
                                        //     params: {
                                        //         equipment_id: 0,
                                        //         sono: route?.params?.sono,
                                        //         jobStatus: route?.params?.jobStatus,
                                        //         custNo: route?.params?.custNo,
                                        //         customerName: route?.params?.customerName,
                                        //         interfacenumber: route?.params?.interfacenumber,
                                        //         customerDesc: route?.params?.customerDesc,
                                        //         work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
                                        //         workorder_step_id: 0,
                                        //         type: 'Add',
                                        //         refreshnewEquipment: refreshnewEquipment,
                                        //         pageName: route?.params?.pageName
                                        //             ? route?.params?.pageName
                                        //             : 'workorder',
                                        //     },
                                        // })
                                        SubNavigation({
                                            to: ADDEQUIPMENT,
                                            navigation: navigation,
                                            params: {
                                                sono: route?.params?.sono,
                                                jobStatus: route?.params?.jobStatus,
                                                custNo: route?.params?.custNo,
                                                customerName: route?.params?.customerName,
                                                interfacenumber: route?.params?.interfacenumber,
                                                customerDesc: route?.params?.customerDesc,
                                                work_order_workflow_id: 0,
                                                workorder_step_id: 0,
                                                pageName: 'workorder',
                                                creation_type: 'Duplicate',
                                                // route: route,
                                                // from_screen: route?.from_screen,
                                            },
                                        })
                                    }
                                >
                                    <Image
                                        source={require('../../../assets/Images/AddMain.png')}
                                        style={styles.deleteimageStyle(23)}
                                    />
                                    <Text style={WorkFlowModalStyles.buttonText2(fontSize)}>
                                        {Strings.CREATE_NEW}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </View>
        </Modal>
    );
};

export default AddEquipmentModal;

const styles = StyleSheet.create({
    deleteimageStyle: size => ({
        height: size,
        width: size,
        resizeMode: 'contain',
    }),
    cancelimageStyle: size => ({
        height: size,
        width: size,
        resizeMode: 'contain',
    }),
    modalHeader: {
        paddingVertical: 10,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderColor: '#ccc',
        backgroundColor: '#f9f9f9',
        alignItems: 'center',
    },
});
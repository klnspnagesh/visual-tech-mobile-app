import React from 'react';
import {
    View,
    Text,
    Modal,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
  } from 'react-native';
import { alignProps, JustifyContentProps, ModalPositions } from '../../../../utils/Values';
// import { CustomerModalStyles } from '../../modals/customermodal/CustomerModalStyles';
// import { CreateWoSaveDiscardStyles } from './CreateWoSaveDiscardStyles';
import Colors from '../../../../utils/Colors';
import { WINDOWWIDTH } from '../../../../utils/constants';
import CustomIcon from '../../../../components/atoms/CustomIcon';
// import { useFontSize } from '../../../../components/FontSizeContext';
const CloseImg = require('../../../../assets/Images/CloseOverlay.png');


const WorkOrderErrorModal = ({
    errorModal,
    HandleCloseErrorModal,
    dynamicFieldErrors,
    modalErrors,
}) => {

// const {fontSize, iconSize} = useFontSize();

    return (
        <View>
            <Modal
                animationType={ModalPositions.FADE}
                transparent={true}
                propagateSwipe={true}
                visible={errorModal}
            >
                <View
                    style={styles.modalContainer}
                >
                    <View style={styles.modalMain}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.header}>Error Details</Text>
                            <TouchableOpacity onPress={HandleCloseErrorModal}>
                                <CustomIcon
                                    imageUrl={CloseImg}
                                />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.errorList}>
                            {modalErrors.length > 0 && (
                                modalErrors.map((error, index) => (
                                    <View key={index} style={styles.errorItem}>
                                        <Text style={styles.bullet}>{'\u2022'}</Text>
                                        <Text style={styles.errorText}>{error}</Text>
                                    </View>
                                ))
                            )
                            }
                        </ScrollView>
                    </View>
                </View>

            </Modal>
        </View>
    )
}
const styles = StyleSheet.create({
    modalContainer: {
        backgroundColor: '#f0efef',
        flex: 1,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
        backgroundColor: Colors.modalbgColor,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#cfcece',
    },
    modalMain: {
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ccc',
        padding: 7,
        backgroundColor: Colors.white,
        shadowColor: Colors.shadow,
        height: 'auto',
        width: (WINDOWWIDTH * 95) / 100,
        shadowOffset: {
            width: 0,
            height: 2,
        },
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 5,
    },
    header: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    errorText: {
        color: 'red',
        fontWeight: '400',
        letterSpacing: 0.5,
    },
    errorItem: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 20,

        // paddingLeft: 15,
    },
    errorList: {
      maxHeight: 310,
      padding: 5,
    },
    bullet: {
    height: 20,
    width: 20,
    fontWeight: 'bold',
    },

});
export default WorkOrderErrorModal

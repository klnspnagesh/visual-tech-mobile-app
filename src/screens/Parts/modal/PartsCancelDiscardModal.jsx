import React from 'react';
// import {
    // Modal,
    // View,
    // Text,
    // StyleSheet,
    // useWindowDimensions,
    // Pressable,
// } from 'react-native';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    useWindowDimensions,
} from 'react-native';
import { scale } from '../../../utils/Responsive';
import DynamicButton from '../../../components/DynamicButton';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DiscardIcon from '../../../assets/Images/Refresh.svg';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import { parts_cancel_discard_modal_test_ids } from '../../../utils/AutomationTestId';
import {theme} from '../../../theme';
// import Colors from '../../../utils/Colors';
import ModalHeader from '../../../components/molecules/ModalHeader';

const PartsCancelDiscardModal = ({
    visible,
    onDiscard,
    onCancel,
}) => {

    const btnSizeValue = 24;

    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>

                <View style={[
                    styles.container,
                    { width: isLandscape ? '60%' : '95%' } // ✅ dynamic width
                ]}>

                    {/* Header */}
                    <ModalHeader
                        title="Discard Changes"
                        onClose={onCancel}
                        closeTestID={parts_cancel_discard_modal_test_ids.close_button}
                        inset={scale(10)}
                        radius={12}
                    />
                    {/* <View style={styles.header}> */}
                    {/*     <Text style={styles.title}> */}
                    {/*         Discard Changes */}
                    {/*     </Text> */}
                    {/*     <Pressable */}
                    {/*         testID={parts_cancel_discard_modal_test_ids.close_button} */}
                    {/*         accessible={true} */}
                    {/*         accessibilityLabel={parts_cancel_discard_modal_test_ids.close_button} */}
                    {/*         onPress={onCancel} */}
                    {/*     > */}
                    {/*         <CloseIcon width={btnSizeValue} height={btnSizeValue} /> */}
                    {/*     </Pressable> */}
                    {/*  */}
                    {/* </View> */}

                    {/* Message */}
                    <View style={styles.messageContainer}>
                        <Text style={styles.message}>
                            Do you want to discard the changes you've made?
                        </Text>

                    </View>
                
                    {/* Footer Buttons */}
                    <View style={styles.footer}>
                        <DynamicButton
                            testID={parts_cancel_discard_modal_test_ids.cancel_button}
                            title={'Cancel'}
                            Icon={CloseMainIcon}
                            btnSizeValue={btnSizeValue}
                            onPress={onCancel}
                        />

                        <DynamicButton
                            testID={parts_cancel_discard_modal_test_ids.discard_button}
                            title="Discard Changes"
                            Icon={DiscardIcon}
                            btnSizeValue={btnSizeValue}
                            onPress={onDiscard}
                        />
                    </View>

                </View>
            </View>
        </Modal>
    );
};

export default React.memo(PartsCancelDiscardModal);

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },

    container: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: scale(10),
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        // backgroundColor: Colors.modalHeaderBg,
        // paddingHorizontal: 8,
        // Cancel the container padding so the red bar runs edge to edge.
        marginTop: -scale(10),
        marginHorizontal: -scale(10),
        marginBottom: scale(8),
        paddingHorizontal: scale(12),
        paddingVertical: scale(8),
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
    },

    title: {
        fontSize: theme.fontSize.base,
        fontWeight: '600',
        color: 'black',
        // color: Colors.modalHeaderText,
        flex: 1,
    },

    messageContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },

    message: {
        fontSize: theme.fontSize.base,
        color: 'black',
        marginBottom: scale(16),
        marginTop: scale(8),
        flexWrap: 'wrap',
    },

    footer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: scale(10),
        paddingBottom: scale(4),
    },
});
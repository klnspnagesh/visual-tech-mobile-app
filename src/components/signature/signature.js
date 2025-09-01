import React, { useRef, useState } from 'react';
import { StyleSheet, View, Image, useWindowDimensions, TouchableOpacity, Text, Modal,ActivityIndicator  } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';
import Colors from '../../utils/Colors';
import {
    ModalPositions,
    IconSizes,
    JustifyContentProps,
    alignProps,
    increaseIconSize,
    FontsFamily,
    FontsValues,
    FlexProps,
} from '../../utils/Values';
import { WINDOWWIDTH } from '../../utils/constants';
import CustomIcon from '../../components/atoms/CustomIcon';
import { useFontSize } from '../FontSizeContext';

const CloseImg = require('../../assets/Images/CloseOverlay.png');
 
const SignatureScreen = ({
    isVisible,
    onClose,
    signatureData,
    onDiscard,
    onSave,
}) => {
    const { fontSize, iconSize } = useFontSize();
    const [signature, setSignature] = useState(null);
    const [loading, setLoading] = useState(false);
    const ref = useRef();
 
    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;
 
    const handleSignature = async (signature) => {
        if (!signature || signature === 'data:,') {
            console.warn("Empty sign");
            setLoading(false);
            return;
        }
        try {
            setSignature(signature);
            await onSave(signature);
        } catch (e) {
            console.error("Save failed", e);
        } finally {
            setLoading(false);
        }
    };
    const handleEmpty = () => {
        console.log('Empty');
    };
 
    const handleClear = () => {
        console.log('Clear success!');
    };

    const handleGoBack = () => {
        ref.current.clearSignature();
    };
 

    const handleSave = () => {
        if (!signature) {
            ref.current.readSignature();
        } else {
            setLoading(true);
            ref.current.readSignature();
        }
    };

 
    return (
        <Modal
            animationType={ModalPositions.FADE}
            transparent={true}
            propagateSwipe={true}
            visible={isVisible}>
            <View style={styles.modalContainer}>
                <View style={styles.modalMain}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.headerText}>Sign Off Workflow</Text>
                        <TouchableOpacity onPress={onClose}>
                            <CustomIcon
                                imageUrl={CloseImg}
                                imageStyle={styles.closeImgStyle(iconSize)}
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={{ padding: 5 }}>
                        <Text style={styles.stepName}>{signatureData?.name}</Text>
                    </View>
                    <View style={styles.container}>
                        <View style={styles.preview}>
                            {signature && (
                                <Image
                                    resizeMode="contain"
                                    style={{ width: '100%', height: '100%' }}
                                    source={{ uri: signature }}
                                />
                            )}
                        </View>
                        <View
                            style={{
                                width: isLandscape ? width * 0.4 : width * 0.9,
                                height: isLandscape ? height * 0.4 : height * 0.4,
                                alignSelf: 'center',
                                justifyContent: 'space-between',
                            }}
>
                            <SignatureCanvas
                                ref={ref}
                                // onEnd={handleEnd}
                                onOK={handleSignature}
                                onEmpty={handleEmpty}
                                onClear={handleClear}
                                autoClear={false}
                                descriptionText="Sign here"
                                clearText="Clear"
                                confirmText="Save"
                                webStyle={`
                     .m-signature-pad {
                       box-shadow: none;
                       border: none;
                       margin: 0;
                       padding: 0;
                     }
                     .m-signature-pad--body {
                       border: none;
                       margin: 0;
                       padding: 0;
                     }
                     body,html {
                       width: 100%;
                       height: 100%;
                       margin: 0;
                       padding: 0;
                       background-color: #FFFFFF;
                       overflow: hidden;
                     }
                   `}
                                penColor="black"
                            />
                            <View style={styles.buttonContainer}>
                                <TouchableOpacity
                                    style={[styles.button, loading && { opacity: 0.6 }]}
                                    onPress={handleGoBack}
                                    disabled={loading}   // disable Clean when loading
                                >
                                    <Text style={styles.buttonText}>Clear</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.button, loading && { opacity: 0.6 }]}
                                    onPress={handleSave}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator size="small" color = {Colors.blue7} />
                                    ) : (
                                        <Text style={styles.buttonText}>Save</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    );
};
 
const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: JustifyContentProps.SPACEBETWEEN,
        paddingVertical: 10,
    },
    preview: {
        // flex:0.2,
        width: '90%',
        height: '10%',
        backgroundColor: '#F8F8F8',
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignContent: alignProps.ITEMSCENTER,
         marginLeft: 30
    },
    buttonContainer: {
        flexDirection: FlexProps.DIRECTIONROW,
        justifyContent: JustifyContentProps.SPACEAROUND,
        marginTop: 10,
    },
    button: {
        backgroundColor: '#333',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,    
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
    },
    buttonContainer: {
        flexDirection: FlexProps.DIRECTIONROW,
        flexWrap: 'wrap',
        justifyContent: JustifyContentProps.CONTENTCENTER,
        marginBottom: 20,
    },
    button: {
        backgroundColor: '#ffffff',
        padding: 10,
        margin: 5,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#bcbcbc',
        minWidth: '40%',
        alignItems: alignProps.ITEMSCENTER,
        borderBottomWidth: 3,
        borderBottomColor: '#bcbcbc',
    },
    buttonText: {
        color: 'black',
        fontSize: 16,
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
    },
    closeImgStyle: iconSize => ({
        height: increaseIconSize(IconSizes.MEDIUM, iconSize),
        width: increaseIconSize(IconSizes.MEDIUM, iconSize),
        marginLeft: 5,
    }),
    modalContainer: {
        backgroundColor: '#f0efef',
        flex: 1,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
        backgroundColor: Colors.modalbgColor,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#cfcece',
        paddingVertical: 20,
    },
    modalMain: {
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ccc',
        padding: 7,
        backgroundColor: Colors.white,
        shadowColor: Colors.shadow,
         height: '70%',
        width: (WINDOWWIDTH * 95) / 100,
        shadowOffset: {
            width: 0,
            height: 2,
        },
    },
    modalHeader: {
        flexDirection: FlexProps.DIRECTIONROW,
        alignItems: alignProps.ITEMSCENTER,
        justifyContent: JustifyContentProps.SPACEBETWEEN,
        padding: 10,
    },
    headerText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#080808',
    },
    stepName: {
        textAlign: 'center',
        fontSize: FontsValues.MEDIUM,
        fontFamily: FontsFamily.SOFIAPROMEDIUM
    }

});
 
export default SignatureScreen;
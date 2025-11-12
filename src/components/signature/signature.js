import React, { useRef, useState } from 'react';
import { StyleSheet, View, Image, useWindowDimensions, TouchableOpacity, Text, Modal, ActivityIndicator } from 'react-native';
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
    signTypes,
} from '../../utils/Values';
import { Varaitions, WINDOWWIDTH } from '../../utils/constants';
import CustomIcon from '../../components/atoms/CustomIcon';
import { useFontSize } from '../FontSizeContext';
import { addUserSignature } from '../../services/TechnicianService';
import { HandleModeChange } from '../../utils/OrientationChange';
const CloseImg = require('../../assets/Images/CloseOverlay.png');
const SignatureScreen = ({
    isVisible,
    onClose,
    signatureData,
    onDiscard,
    onSave,
    isLoading = false,
    signatureType,
}) => {
    const { fontSize, iconSize } = useFontSize();
    const [signature, setSignature] = useState(null);
    const ref = useRef();

    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;

    const orientation = HandleModeChange();

    const padWidth = isLandscape ? width * 0.4 : width * 0.9;
    const padHeight = isLandscape ? height * 0.4 : height * 0.4;
    const guideLineTop = padHeight * 0.001; // 0.9% height
        const guideTextTop = padHeight * 0.5; // 50% height

    const handleSignature = async (signature) => {
        if (!signature || signature === 'data:,') {
            console.warn("Empty sign");
            return;
        }
        try {
            setSignature(signature);
            await onSave(signature);
        } catch (e) {
            console.error("Save failed", e);
        }
    };
    const handleEmpty = () => {
        console.log('Empty');
    };

    const handleClear = () => {
        console.log('Clear success!');
    };

    const handleEnd = () => {
        ref.current.readSignature();
    };

    const handleDiscardChanges = () => {
        onDiscard();
    };

    const handleGoBack = () => {
        ref.current.clearSignature();
    };

    const handleSave = () => {
        if (!signature) {
            ref.current.readSignature(); // triggers onOK
        } else {
            // If you want to re-read signature anyway:
            ref.current.readSignature();
        }
    };


    return (
        <Modal supportedOrientations={['portrait', 'landscape']}
            animationType={ModalPositions.FADE}
            transparent={true}
            propagateSwipe={true}
            visible={isVisible}>
            <View style={styles.modalContainer}>
                <View style={styles.modalMain(orientation)}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.headerText}>
                        {signatureType.workflow
                        ? 'Sign Off Workflow'
                        : signatureType.master_form
                        ? 'Sign Form'
                        : ''
                        }
                        </Text>
                        <TouchableOpacity onPress={onClose} disabled={isLoading}>
                            <CustomIcon
                                imageUrl={CloseImg}
                                imageStyle={styles.closeImgStyle(iconSize)}
                            />
                        </TouchableOpacity>
                    </View>

                    <View>
                        <Text style={styles.stepName}>Step Name : <Text style={{fontFamily:FontsFamily.SOFIAPROREGULAR}}>{signatureData?.name}</Text></Text>
                    </View>
                
                    <View>
                        {signatureData?.step_instructions.length > 0 &&
                            <Text style={styles.stepName}>Instructions: <Text style={{fontFamily:FontsFamily.SOFIAPROREGULAR}}>{signatureData?.step_instructions}</Text></Text>}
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
                                height: isLandscape ? height * 0.35 : height * 0.3,
                                alignSelf: 'center',
                                justifyContent: 'space-between',
                                borderWidth: 1,
                                borderStyle: 'dashed',
                                marginTop: 10,
                            }} pointerEvents={isLoading ? 'none' : 'auto'}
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
                              //  backgroundColor='#BFBDBD'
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
                       background-color: #b7b6b6ff;
                       overflow: hidden;
                     }
                   `}
                                penColor="black"
                            />
                           
                       
                        </View>
                        <View style={styles.buttonContainer}>
                            <TouchableOpacity
                                style={[styles.button, isLoading && { opacity: 0.6 }]}
                                onPress={handleGoBack}
                                disabled={isLoading}   // disable Clean when loading
                            >
                                <Text style={styles.buttonText}>Clear</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, isLoading && { opacity: 0.6 }]}
                                onPress={handleSave}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <ActivityIndicator size="small" color={Colors.blue7} />
                                ) : (
                                    <Text style={styles.buttonText}>Save</Text>
                                )}
                            </TouchableOpacity>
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
         paddingVertical: 5,
    },
    preview: {
        // flex:0.2,
        width: '90%',
        height: '10%',
        backgroundColor: '#F8F8F8',
        justifyContent: 'center',
        alignContent: 'center',
        // marginTop: 15,
        /* marginRight:55, */
        marginLeft: 30
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        // marginTop: 10,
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
    modalMain:orientation =>( {
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ccc',
        padding: 7,
        backgroundColor: Colors.white,
        shadowColor: Colors.shadow,
        height: orientation === Varaitions.LANDSCAPE ? '95%' :'60%',
        width: (WINDOWWIDTH * 95) / 100,
        shadowOffset: {
            width: 0,
            height: 2,
        },
    }),
    modalHeader: {
        flexDirection: FlexProps.DIRECTIONROW,
        alignItems: alignProps.ITEMSCENTER,
        justifyContent: JustifyContentProps.SPACEBETWEEN,
        // padding: 10,
    },
    headerText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#080808',
    },
    optionText: {
        padding: 8,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#cfcece',
        color: '#141414',
        width: '100%',
    },
    guideLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        borderTopWidth:2,
        height:140,
        borderBottomWidth: 2,
        borderLeftWidth: 2,
        borderRightWidth: 2,
        borderStyle: 'dashed',
        borderColor: '#5a5a5a',
        opacity: 0.8,
        zIndex: 2,
    },
    guideText: {
        position: 'absolute',
        left: 10,
        fontSize: 12,
        color: '#333',
        backgroundColor: 'rgba(255,255,255,0.7)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        zIndex: 1,
    },
    stepName: {
        // fontSize: 12,
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
        // fontWeight:"bold"
    }
});

export default SignatureScreen;
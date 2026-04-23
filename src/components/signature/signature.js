import React, { useRef, useState } from 'react';
import { StyleSheet, View, Image, useWindowDimensions, Text, Modal, ActivityIndicator,Pressable } from 'react-native';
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
import DynamicButton from '../DynamicButton';
const CloseImg = require('../../assets/Images/CloseOverlay.png');
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import SaveIcon from '../../assets/Images/save.svg';
import { scale } from '../../utils/Responsive';

const signatureWebStyle = `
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
</style><script>
(function () {
  function cropToContent(canvas) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width; var h = canvas.height;
    var data;
    try { data = ctx.getImageData(0, 0, w, h).data; } catch(e) { return canvas.toDataURL('image/png'); }
    var minX = w, maxX = 0, minY = h, maxY = 0, found = false;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var idx = (y * w + x) * 4;
        if (data[idx + 3] > 20) {
          found = true;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    if (!found) return canvas.toDataURL('image/png');
    var pad = 15;
    minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
    var cw = maxX - minX + 1; var ch = maxY - minY + 1;
    var out = document.createElement('canvas');
    out.width = cw; out.height = ch;
    var octx = out.getContext('2d');
    octx.fillStyle = 'white'; octx.fillRect(0, 0, cw, ch);
    octx.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
    return out.toDataURL('image/png');
  }
  var attempts = 0;
  var poll = setInterval(function () {
    if (++attempts > 150) { clearInterval(poll); return; }
    if (typeof window.readSignature === 'function') {
      clearInterval(poll);
      window.readSignature = function () {
        var canvas = document.querySelector('canvas');
        if (!canvas) return;
        try { window.ReactNativeWebView.postMessage(cropToContent(canvas)); } catch(e) {}
      };
    }
  }, 50);
})();
</script><style>`;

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


    const btnSizeValue = increaseIconSize(22, iconSize);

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
    const handleEmpty = () => {};

    const handleClear = () => {};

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
            <View style={styles.modalContainer(isLandscape)}>
                <View style={styles.modalMain(orientation, isLandscape)}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.headerText}>
                        {signatureType.workflow
                        ? 'Sign Off Workflow'
                        : signatureType.master_form
                        ? 'Sign Form'
                        : ''
                        }
                        </Text>
                        <Pressable onPress={onClose} disabled={isLoading}>
                            <CustomIcon
                                imageUrl={CloseImg}
                                imageStyle={styles.closeImgStyle(iconSize)}
                            />
                        </Pressable>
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
                                width: isLandscape ? width * 0.95 : width * 0.9,
                                height: isLandscape ? height * 0.5 : height * 0.3,
                                alignSelf: 'center',
                                justifyContent: 'space-between',
                                borderWidth: 1,
                                borderStyle: 'dashed',
                                marginTop: 10,
                            }} pointerEvents={isLoading ? 'none' : 'auto'}
                        >
                            <SignatureCanvas
                                key={isLandscape ? 'landscape' : 'portrait'}
                                ref={ref}
                                onOK={handleSignature}
                                onEmpty={handleEmpty}
                                onClear={handleClear}
                                autoClear={false}
                                descriptionText="Sign here"
                                clearText="Clear"
                                confirmText="Save"
                                webStyle={signatureWebStyle}
                                penColor="black"
                            />
                           
                       
                        </View>


                        <View style={styles.footer(isLandscape)}>
                            <DynamicButton
                                title={'Clear'}
                                Icon={CloseMainIcon}
                                btnSizeValue={btnSizeValue}
                                onPress={handleGoBack}
                                disabled={isLoading}
                            />
                            <DynamicButton
                                title="Save"
                                Icon={SaveIcon}
                                btnSizeValue={btnSizeValue}
                                onPress={handleSave}
                                loading={isLoading}
                            />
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
    closeImgStyle: iconSize => ({
        height: increaseIconSize(IconSizes.MEDIUM, iconSize),
        width: increaseIconSize(IconSizes.MEDIUM, iconSize),
        marginLeft: 5,
    }),
    modalContainer: isLandscape => ({
        flex: 1,
        justifyContent: isLandscape ? JustifyContentProps.CONTENTCENTER : JustifyContentProps.CONTENTCENTER,
        alignItems: isLandscape ? alignProps.ITEMSCENTER : alignProps.ITEMSCENTER,
        backgroundColor: Colors.modalbgColor,
        borderRadius: isLandscape ? 0 : 5,
        borderWidth: isLandscape ? 0 : 1,
        borderColor: '#cfcece',
        paddingVertical: isLandscape ? 0 : 20,
    }),
    modalMain: (orientation, isLandscape) => ({
        borderRadius: isLandscape ? 0 : 5,
        borderWidth: isLandscape ? 0 : 1,
        borderColor: '#ccc',
        padding: 7,
        backgroundColor: Colors.white,
        shadowColor: Colors.shadow,
        height: isLandscape ? '100%' : (orientation === Varaitions.LANDSCAPE ? '95%' : '60%'),
        width: isLandscape ? '100%' : (WINDOWWIDTH * 95) / 100,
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
    stepName: {
        // fontSize: 12,
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
        // fontWeight:"bold"
    },
    footer: isLandscape => ({
        flexDirection: 'row',
        justifyContent: 'center',
        gap: scale(10),
        paddingBottom: isLandscape ? scale(8) : scale(15),
        paddingTop: isLandscape ? scale(8) : 0,
    }),

});

export default SignatureScreen;
import React, { useRef, useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// import { StyleSheet, View, Image, Text, Modal, Pressable, Dimensions, Alert, ScrollView } from 'react-native';
import { StyleSheet, View, Image, Text, Modal, Dimensions, Alert, ScrollView } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
    ModalPositions,
    JustifyContentProps,
    alignProps,
  scaleIconBox,
    FlexProps,
} from '../../utils/Values';
import { Varaitions, WINDOWWIDTH } from '../../utils/constants';
import CustomIcon from '../../components/atoms/CustomIcon';
import { useFontSize } from '../FontSizeContext';
import { HandleModeChange } from '../../utils/OrientationChange';
import DynamicButton from '../DynamicButton';
const CloseImg = require('../../assets/Images/CloseOverlay.png');
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import SaveIcon from '../../assets/Images/save.svg';
import { scale } from '../../utils/Responsive';
import { reusable_component_test_ids } from '../../utils/AutomationTestId';
import ModalHeader from '../molecules/ModalHeader';
 
export const signatureWebStyle = `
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
  canvas {
    opacity: 0;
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
  // The pad stores stroke points as raw pixel coordinates relative to the
  // canvas' on-screen (CSS) size, not normalized. Rotating changes that
  // size and shape, so points must be rescaled proportionally or they land
  // outside the new canvas (signature appears clipped/missing). Track the
  // last known CSS size to compute that scale factor on each resize.
  var lastClientWidth = 0;
  var lastClientHeight = 0;

  function fitDataURL(dataUrl, options, callback) {
    var self = this;
    var img = new Image();
    self._reset();
    img.onload = function () {
      var canvas = self.canvas;
      var ctx = self._ctx;
      var ratio = Math.max(window.devicePixelRatio || 1, 1);
      var cw = canvas.width / ratio;
      var ch = canvas.height / ratio;
      var iw = img.width / ratio;
      var ih = img.height / ratio;
      var s = Math.min(1, cw / iw, ch / ih);
      var w = iw * s;
      var h = ih * s;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      ctx.globalCompositeOperation = self._isDrawing ? 'source-over' : 'destination-out';
      if (callback) callback();
    };
    img.onerror = function (error) {
      if (callback) callback(error);
    };
    img.src = dataUrl;
    self._isEmpty = false;
    if (!self._startingSignature) self._startingSignature = dataUrl;
  }

  function scalePointGroups(pointGroups, scaleX, scaleY) {
    var out = [];
    for (var i = 0; i < pointGroups.length; i++) {
      var group = pointGroups[i];
      var points = [];
      for (var j = 0; j < group.points.length; j++) {
        var p = group.points[j];
        points.push({ x: p.x * scaleX, y: p.y * scaleY, time: p.time });
      }
      out.push({
        color: group.color,
        dotSize: group.dotSize,
        minWidth: group.minWidth,
        maxWidth: group.maxWidth,
        compositeOperation: group.compositeOperation,
        points: points,
      });
    }
    return out;
  }
 
  function handleResize() {
    var canvas = document.querySelector('canvas');
    var pad = window.signaturePad;
    if (!canvas || !pad) return;

    var newWidth = canvas.clientWidth;
    var newHeight = canvas.clientHeight;
    if (!newWidth || !newHeight) return;

    var pointGroups = pad.toData();
    var hasContent = pointGroups && pointGroups.length > 0;
    var scaleX = lastClientWidth ? newWidth / lastClientWidth : 1;
    var scaleY = lastClientHeight ? newHeight / lastClientHeight : 1;
    // A signature loaded via the dataURL prop is painted onto the canvas as
    // a raster image (SignaturePad.fromDataURL), not as stroke point data, so
    // it never shows up in pad.toData(). The library stashes that raw image
    // on _startingSignature; without redrawing it here the resize below wipes
    // the bitmap and the existing signature vanishes on rotation.
    var startingSignature = pad._startingSignature;

    var ratio = Math.max(window.devicePixelRatio || 1, 1);
    var ctx = canvas.getContext('2d');
    canvas.width = newWidth * ratio;
    canvas.height = newHeight * ratio;
    ctx.scale(ratio, ratio);

    if (startingSignature) {
      pad.fromDataURL(startingSignature, {}, function () {
        if (hasContent) {
          pad.fromData(scalePointGroups(pointGroups, scaleX, scaleY), true);
        }
      });
    } else if (hasContent) {
      pad.fromData(scalePointGroups(pointGroups, scaleX, scaleY));
    }

    lastClientWidth = newWidth;
    lastClientHeight = newHeight;
  }
 
  function showCanvas() {
    var canvas = document.querySelector('canvas');
    if (canvas) canvas.style.opacity = '1';
  }

  var attempts = 0;
  var poll = setInterval(function () {
    if (++attempts > 150) { clearInterval(poll); showCanvas(); return; }
    if (typeof window.readSignature === 'function' && window.signaturePad) {
      clearInterval(poll);
      window.signaturePad.fromDataURL = fitDataURL;
      if (window.signaturePad._startingSignature && !window.signaturePad.toData().length) {
        window.signaturePad.fromDataURL(window.signaturePad._startingSignature, {}, showCanvas);
      } else {
        showCanvas();
      }
      window.readSignature = function () {
        var canvas = document.querySelector('canvas');
        var pad = window.signaturePad;
        if (!canvas || !pad) return;
        // cropToContent falls back to returning the full (blank) canvas as a
        // valid-looking data URL when nothing was drawn, which would slip
        // past the "empty" check on the RN side. Ask the pad itself first.
        if (pad.isEmpty()) {
          try { window.ReactNativeWebView.postMessage('EMPTY'); } catch(e) {}
          return;
        }
        try { window.ReactNativeWebView.postMessage(cropToContent(canvas)); } catch(e) {}
      };
      var canvas = document.querySelector('canvas');
      lastClientWidth = canvas ? canvas.clientWidth : 0;
      lastClientHeight = canvas ? canvas.clientHeight : 0;
      // Rotating the device changes the WebView's viewport, so redraw the
      // existing strokes at the new size instead of remounting the whole
      // canvas on rotation (which was wiping out unsaved signatures).
      window.addEventListener('resize', handleResize);
      // The pad sizes the canvas once, at page load. If the WebView has no size
      // yet at that moment (opening the modal right after closing it can do
      // this), the canvas stays 0x0: the pad looks normal but takes no strokes,
      // and no window resize follows to fix it. Resize whenever the canvas'
      // on-screen size stops matching its pixel size.
      if (canvas && window.ResizeObserver) {
        new ResizeObserver(function () {
          var ratio = Math.max(window.devicePixelRatio || 1, 1);
          if (canvas.width !== Math.floor(canvas.clientWidth * ratio) ||
              canvas.height !== Math.floor(canvas.clientHeight * ratio)) {
            handleResize();
          }
        }).observe(canvas);
      }
    }
  }, 50);
})();
</script><style>`;
 
const SignatureScreen = ({
    isVisible,
    onClose,
    signatureData,
    onSave,
    isLoading = false,
    signatureType,
    existingSignatureUri,
}) => {
    const { iconSize } = useFontSize();
    const [signature, setSignature] = useState(null);
    // The signature WebView mis-sizes its canvas (and silently drops touches)
    // if it mounts before the Modal finishes presenting. Defer the canvas
    // mount until the Modal's onShow fires so it lays out against final
    // dimensions; reset when the Modal hides so it re-defers next open.
    const [canvasReady, setCanvasReady] = useState(false);
    const ref = useRef();
    const insets = useSafeAreaInsets();
 
    useEffect(() => {
        if (!isVisible) {
            setCanvasReady(false);
            return;
        }
        // onShow is not guaranteed to fire (e.g. when this opens while another
        // Modal is still dismissing), and without it the canvas never mounts and
        // the pad takes no input. Mount it anyway once the fade-in has finished.
        const fallback = setTimeout(() => setCanvasReady(true), 500);
        return () => clearTimeout(fallback);
    }, [isVisible]);
 
    // useWindowDimensions does NOT update inside a Modal on iOS when the device
    // rotates. HandleModeChange uses react-native-orientation-locker which fires
    // correctly in every context, so derive isLandscape from it instead.
    const orientation = HandleModeChange();
    const isLandscape = orientation === Varaitions.LANDSCAPE;
 
    // On iOS the Modal doesn't reliably report landscape dimensions to the
    // layout engine, so a flex-only card gets sized against a portrait-height
    // space and overflows the visible viewport (header clips off the top,
    // buttons off the bottom, leaving only the canvas). Derive the true
    // landscape viewport orientation-agnostically (min/max) so even stale
    // portrait values from Dimensions resolve to the correct size, then cap
    // and centre the card within it.
    const { width: winW, height: winH } = Dimensions.get('window');
    const viewportWidth = Math.max(winW, winH);
    const viewportHeight = Math.min(winW, winH);
 
 
    const btnSizeValue = 22;
 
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
        Alert.alert('Signature Required', 'Please provide a signature before saving.');
    };
 
    const handleClear = () => {};
 
    const handleGoBack = () => {
        ref.current.clearSignature();
    };
 
    const handleSave = () => {
        ref.current.readSignature();
    };
 
 
    return (
        <Modal supportedOrientations={['portrait', 'landscape']}
            animationType={ModalPositions.FADE}
            transparent={true}
            propagateSwipe={true}
            onShow={() => setCanvasReady(true)}
            visible={isVisible}>
            <View style={styles.modalContainer}>
                <View style={styles.modalMain(orientation, isLandscape, viewportWidth, viewportHeight, insets)}>
                    <ModalHeader
                        title={signatureType.workflow
                        ? 'Sign Off Workflow'
                        : signatureType.master_form
                        ? 'Sign Form'
                        : ''
                        }
                        onClose={onClose}
                        closeDisabled={isLoading}
                        closeTestID={reusable_component_test_ids.signature_close_button}
                        closeIcon={
                            <CustomIcon
                                imageUrl={CloseImg}
                                imageStyle={styles.closeImgStyle(iconSize)}
                            />
                        }
                        inset={7}
                        radius={5}
                    />
                    {/* <View style={styles.modalHeader}> */}
                    {/*     <Text style={styles.headerText}> */}
                    {/*     {signatureType.workflow */}
                    {/*     ? 'Sign Off Workflow' */}
                    {/*     : signatureType.master_form */}
                    {/*     ? 'Sign Form' */}
                    {/*     : '' */}
                    {/*     } */}
                    {/*     </Text> */}
                    {/*     <Pressable */}
                    {/*         onPress={onClose} */}
                    {/*         disabled={isLoading} */}
                    {/*         testID={reusable_component_test_ids.signature_close_button} */}
                    {/*         accessible={true} */}
                    {/*         accessibilityLabel={reusable_component_test_ids.signature_close_button} */}
                    {/*     > */}
                    {/*         <CustomIcon */}
                    {/*             imageUrl={CloseImg} */}
                    {/*             imageStyle={styles.closeImgStyle(iconSize)} */}
                    {/*         /> */}
                    {/*     </Pressable> */}
                    {/* </View> */}
 
                    {/* Capped and scrollable: a long instruction at a large text size
                        otherwise pushed the pad and its Save button out of the card. */}
                    <ScrollView style={styles.stepInfo}>
                        <View>
                            <Text style={styles.stepName}>Step Name : <Text style={{fontFamily:theme.fontFamily.regular}}>{signatureData?.name}</Text></Text>
                        </View>
               
                        <View>
                            {signatureData?.step_instructions.length > 0 &&
                                <Text style={styles.stepName}>Instructions: <Text style={{fontFamily:theme.fontFamily.regular}}>{signatureData?.step_instructions}</Text></Text>}
                        </View>
                    </ScrollView>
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
                                flex: 1,
                                width: isLandscape ? '95%' : '90%',
                                alignSelf: 'center',
                                // borderWidth: 1,
                                // borderStyle: 'dashed',
                                marginTop: 10,
                                marginBottom: 5,
                            }}
                            //  pointerEvents={isLoading ? 'none' : 'auto'}
                            testID={reusable_component_test_ids.signature_pad_container}
                            accessible={true}
                            accessibilityLabel={reusable_component_test_ids.signature_pad_container}
                        >
                            <View style={{ flex: 1 }} pointerEvents={isLoading ? 'none' : 'auto'}>
                                {canvasReady && (
                                    <SignatureCanvas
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
                                        dataURL={existingSignatureUri || ''}
                                        testID={reusable_component_test_ids.signature_canvas}
                                        accessible={true}
                                        accessibilityLabel={reusable_component_test_ids.signature_canvas}
                                    />
                                )}
                            </View>

                            <View style={styles.dashedBorder} pointerEvents="none" testID={reusable_component_test_ids.signature_pad_dashed_border} />
 
                           
                       
                        </View>
 
 
                        <View style={styles.footer(isLandscape)}>
                            <DynamicButton
                                title={'Clear'}
                                Icon={CloseMainIcon}
                                testID={reusable_component_test_ids.signature_clear_button}
                                btnSizeValue={btnSizeValue}
                                onPress={handleGoBack}
                                disabled={isLoading}
                                style={isLandscape && styles.footerButton}
                            />
                            <DynamicButton
                                title="Save"
                                Icon={SaveIcon}
                                testID={reusable_component_test_ids.signature_save_button}
                                btnSizeValue={btnSizeValue}
                                onPress={handleSave}
                                loading={isLoading}
                                style={isLandscape && styles.footerButton}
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
        paddingVertical: 5,
    },
    preview: {
        width: '90%',
        height: '10%',
        backgroundColor: '#F8F8F8',
        justifyContent: 'center',
        alignSelf: 'center',
    },
    closeImgStyle: iconSize => ({
        height: scaleIconBox(theme.iconSize.px22),
        width: scaleIconBox(theme.iconSize.px22),
        marginLeft: 5,
    }),
    modalContainer: {
        flex: 1,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        // Centre the card in both orientations. In landscape the card carries
        // its own explicit viewport-derived dimensions, so centring maps it
        // onto the visible area even when the Modal's own frame is mis-sized.
        alignItems: alignProps.ITEMSCENTER,
        backgroundColor: Colors.modalbgColor,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#cfcece',
        paddingVertical: 20,
    },
    modalMain: (orientation, isLandscape, viewportWidth, viewportHeight, insets) => ({
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ccc',
        padding: 7,
        backgroundColor: Colors.white,
        shadowColor: Colors.shadow,
        alignSelf: 'center',
        flex: undefined,
        // In landscape, cap the card well short of the full viewport (unlike a
        // full-bleed card) so it reads as a centred dialog like portrait does,
        // while still guaranteeing it fits inside the safe area on either
        // platform instead of relying on a stale portrait-height flex space.
        height: isLandscape
            ? Math.min(viewportHeight * 0.94, viewportHeight - insets.top - insets.bottom - 16)
            : (orientation === Varaitions.LANDSCAPE ? '95%' : '60%'),
        width: isLandscape
            ? Math.min(viewportWidth * 0.72, viewportWidth - insets.left - insets.right - 16)
            : (WINDOWWIDTH * 95) / 100,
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
        // backgroundColor: Colors.modalHeaderBg,
        // paddingHorizontal: 8,
        // Cancel the modalMain padding so the red bar runs edge to edge.
        marginTop: -7,
        marginHorizontal: -7,
        marginBottom: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderTopLeftRadius: 5,
        borderTopRightRadius: 5,
    },
    headerText: {
        fontSize: theme.fontSize.lg,
        fontWeight: 'bold',
        color: '#080808',
        // color: Colors.modalHeaderText,
    },
    stepInfo: {
        flexGrow: 0,
        maxHeight: '30%',
    },
    stepName: {
        // fontSize: theme.fontSize.xs,
        fontFamily: theme.fontFamily.medium,
        // fontWeight:"bold"
    },
    footer: isLandscape => ({
        flexDirection: 'row',
        justifyContent: 'center',
        gap: scale(10),
        paddingBottom: isLandscape ? scale(8) : scale(15),
        paddingTop: isLandscape ? scale(8) : scale(12),
    }),
    // DynamicButton's own width is 45% of its parent; on a landscape-width
    // container that balloons into oversized, far-apart buttons, so cap it.
    footerButton: {
        maxWidth: scale(160),
    },
    dashedBorder: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderWidth: 1,
        borderStyle: 'dotted',
    },
});
 
export default SignatureScreen;
 
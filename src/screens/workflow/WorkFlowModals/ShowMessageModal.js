import React from 'react';
import {View, Text, Modal, StyleSheet, ScrollView, ActivityIndicator, Image} from 'react-native';
// import CustomButton from '../../../components/atoms/CustomButton';
import ThemedPressable, {ButtonLabel, useButtonPaint} from '../../../components/atoms/ThemedPressable';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { WorkFlowModalStyles } from './WorkFlowModalStyles';
import {theme} from '../../../theme';
import { alignProps, FlexProps, JustifyContentProps, ModalPositions, scaleIconBox } from '../../../utils/Values';
import { WINDOWHEIGHT } from '../../../utils/constants';
import CheckRing from '../../../assets/Images/CheckRing.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const isOkLabel = label => typeof label === 'string' && label.trim().toLowerCase() === Strings.BTNPOSITIVE.toLowerCase();
const isCancelLabel = label => typeof label === 'string' && label.trim().toLowerCase() === Strings.CANCEL.toLowerCase();
const resolveButtonIcon = label => (isOkLabel(label) ? CheckRing : isCancelLabel(label) ? CloseRoundIcon : null);

// PNG icons aren't reached by SvgTint, so tint them to the button's text colour.
const ButtonImage = ({source, style}) => {
  const paint = useButtonPaint();
  return <Image source={source} style={[style, paint && {tintColor: paint.text}]} />;
};

// Same layout as the CustomButton it replaced, painted with the tenant's
// button colours (header fill, tertiary while pressed).
const MessageButton = ({testID, btnStyle, text, onClick, textStyle, SvgIcon, imageUrl, imageStyle, iconStyle}) => (
  <ThemedPressable
    testID={testID}
    accessibilityLabel={testID}
    accessible={true}
    style={btnStyle}
    onPress={onClick}>
    {text && <ButtonLabel style={textStyle}>{text}</ButtonLabel>}
    {SvgIcon && <SvgIcon width={theme.iconSize.sm} height={theme.iconSize.sm} style={iconStyle} />}
    {imageUrl && <ButtonImage source={imageUrl} style={imageStyle} />}
  </ThemedPressable>
);

const ShowMessageModal = ({
    handleMessageModal,
    messageModalVisible,
    showMessage,
    type,
    closeModal,
    multipleActions,
    primaryResponseButton,
    secondaryResponseButton,
    primaryButtonIcon,
    secondaryButtonIcon,
    primaryButtonImageUrl,
    secondaryButtonImageUrl,
    isLoading,
    centerMessage,
    // Optional header title; callers send all kinds of messages, so the
    // header falls back to a generic "Message".
    title,
}) => {
  const {fontSize} = useFontSize();
  // PNG button icons (e.g. the equipment delete trash) don't scale on their own
  // like .svg icons do, so size them with the icon setting here.
  const buttonImageSize = { width: scaleIconBox(20), height: scaleIconBox(20) };

  const orientation = HandleModeChange();

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={messageModalVisible}
        supportedOrientations={['portrait', 'landscape']}
        >
        <View style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
              <ModalHeader title={title || Strings.MESSAGE} numberOfLines={0} radius={10} />
              <View style={styles.modalView}>
                <View style={styles.contentView}>
                  {/* Scrolls a long message at a large text size instead of clipping it. */}
                  <ScrollView style={{ maxHeight: WINDOWHEIGHT * 0.5 }}>
                    <Text style={[styles.message(fontSize), centerMessage && styles.messageCentered]}>
                      {showMessage}
                    </Text>
                  </ScrollView>
                  {isLoading && (
                    <ActivityIndicator size="large" color={Colors.blue7} style={styles.loadingIndicator} />
                  )}
                  {!isLoading && (
                  <View style={[styles.buttonRow, multipleActions && styles.buttonRowMultiple]}>
                  {multipleActions &&
                    <View style={[styles.customButtonView, styles.customButtonViewMultiple]}>
                    {/* <CustomButton
                      testID={workflow_modal_test_ids.workflow_show_message_secondary}
                      btnStyle={[styles.cancelButton, styles.cancelButtonMultiple]}
                      text={secondaryResponseButton}
                      onClick={closeModal}
                      textStyle={[styles.buttonText2(fontSize), styles.buttonTextMultiple]}
                      SvgIcon={secondaryButtonIcon ? secondaryButtonIcon : (!secondaryButtonImageUrl ? resolveButtonIcon(secondaryResponseButton) : null)}
                      imageUrl={secondaryButtonImageUrl ? secondaryButtonImageUrl : null}
                      imageStyle={[styles.buttonImageStyle, buttonImageSize]}
                      iconStyle={styles.buttonIconStyle}
                    /> */}
                    <MessageButton
                      testID={workflow_modal_test_ids.workflow_show_message_secondary}
                      btnStyle={[styles.cancelButton, styles.cancelButtonMultiple]}
                      text={secondaryResponseButton}
                      onClick={closeModal}
                      textStyle={[styles.buttonText2(fontSize), styles.buttonTextMultiple]}
                      SvgIcon={secondaryButtonIcon ? secondaryButtonIcon : (!secondaryButtonImageUrl ? resolveButtonIcon(secondaryResponseButton) : null)}
                      imageUrl={secondaryButtonImageUrl ? secondaryButtonImageUrl : null}
                      imageStyle={[styles.buttonImageStyle, buttonImageSize]}
                      iconStyle={styles.buttonIconStyle}
                    />
                  </View>
                  }
                  <View style={[styles.customButtonView, multipleActions && styles.customButtonViewMultiple]}>
                    {/* <CustomButton
                      testID={workflow_modal_test_ids.workflow_show_message_primary}
                      btnStyle={[styles.cancelButton, multipleActions && styles.cancelButtonMultiple]}
                      text={primaryResponseButton}
                      onClick={handleMessageModal}
                      textStyle={[styles.buttonText2(fontSize), multipleActions && styles.buttonTextMultiple]}
                      SvgIcon={primaryButtonIcon ? primaryButtonIcon : (!primaryButtonImageUrl ? resolveButtonIcon(primaryResponseButton) : null)}
                      imageUrl={primaryButtonImageUrl ? primaryButtonImageUrl : null}
                      imageStyle={[styles.buttonImageStyle, buttonImageSize]}
                      iconStyle={styles.buttonIconStyle}
                    /> */}
                    <MessageButton
                      testID={workflow_modal_test_ids.workflow_show_message_primary}
                      btnStyle={[styles.cancelButton, multipleActions && styles.cancelButtonMultiple]}
                      text={primaryResponseButton}
                      onClick={handleMessageModal}
                      textStyle={[styles.buttonText2(fontSize), multipleActions && styles.buttonTextMultiple]}
                      SvgIcon={primaryButtonIcon ? primaryButtonIcon : (!primaryButtonImageUrl ? resolveButtonIcon(primaryResponseButton) : null)}
                      imageUrl={primaryButtonImageUrl ? primaryButtonImageUrl : null}
                      imageStyle={[styles.buttonImageStyle, buttonImageSize]}
                      iconStyle={styles.buttonIconStyle}
                    />
                  </View>
                  </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ShowMessageModal;
const styles = StyleSheet.create({
  saveButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  cancelButton: {
    width: '65%',
    // backgroundColor: Colors.blue7,
    minHeight: 35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth:3,
    
    // borderBottomWidth: 3,
    // elevation: 5,
  },
  buttonText: fontSize => ({
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.black,
    color: Colors.black,
    letterSpacing: theme.letterSpacing.wider,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText2: fontSize => ({
    fontSize: theme.fontSize.base,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
    fontFamily: theme.fontFamily.medium,
    marginRight: 6,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText3: fontSize => ({
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.black,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
    // textTransform: alignProps.UPPERCASE,
  }),
    message: fontSize => ({
        textAlign: 'left',
        fontSize: theme.fontSize.px19,
        fontFamily: theme.fontFamily.medium,
        color: Colors.black3,
    }),
    messageCentered: {
        textAlign: 'center',
    },
    loadingIndicator: {
        alignSelf: 'center',
        marginBottom: 10,
    },
  modalView: {
    backgroundColor: Colors.white,
    width: '97%',
    borderRadius: 10,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    padding: 16,
    // The ModalHeader above already leaves space under the title; the old
    // top padding doubled it into a large gap.
    paddingTop: 0,
    maxHeight: '80%',
  },
    customButtonView: {
        flexDirection: FlexProps.DIRECTIONROW,
        justifyContent: JustifyContentProps.SPACEEVENLY,
        marginTop: 20,
        marginBottom: 0,
    },
    buttonRow: {
        flexDirection: FlexProps.DIRECTIONROW,
        justifyContent: JustifyContentProps.CONTENTCENTER,
    },

    buttonRowMultiple: {
        width: '100%',
        alignItems: 'stretch',
    },
    customButtonViewMultiple: {
        flex: 1,
        marginHorizontal: 4,
    },
    cancelButtonMultiple: {
        width: '100%',
        height: undefined,
        minHeight: 35,
        paddingVertical: 6,
        paddingHorizontal: 6,
    },
    buttonTextMultiple: {
        flexShrink: 1,
        textAlign: 'center',
    },
  contentView: {
    paddingHorizontal: 15,
    marginTop: 2,
    borderRadius: 8,
  },
  buttonImageStyle: {
    height: 20,
    width: 20,
    resizeMode: 'contain',
    marginLeft: 4
  },
  buttonIconStyle: {
    marginLeft: 4
  },
  // Red header bar on the outer card (pswdmodalView, no padding, radius 10),
  // so it spans the full card width rather than the 97%-wide inner modalView.
  header: {
    alignSelf: 'stretch',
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
});

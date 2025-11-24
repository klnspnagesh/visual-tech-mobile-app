import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { CustomerModalStyles } from '../../workorder/modals/customermodal/CustomerModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AttachmentDimensions,
  FlexProps,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import { WINDOWHEIGHT, WINDOWWIDTH } from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { HandleModeChange } from '../../../utils/OrientationChange';
const Close = '../../../assets/Images/CloseOverlay.png';
 
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
 
import StepTableComponent from '../../../utils/StepTableComponent';
 
const RequiredStepsExistModal = ({ ...props }) => {
  const { fontSize, iconSize } = useFontSize();
 
 
  const orientation = HandleModeChange();
  
 
 
  const iconSizeValue = increaseIconSize(24, iconSize);
 
 
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.onVisible}>
        {/* <TouchableOpacity
          style={CustomerModalStyles.mainView}
          onPress={props.onClose}> */}
          <View  style={CustomerModalStyles.mainView}>
            {/* <TouchableWithoutFeedback> */}
              <View style={CustomerModalStyles.newView(orientation)}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      padding: 5,
                      backgroundColor: Colors.blue7,
                      borderTopRightRadius: 8,
                      borderTopLeftRadius: 8
                    }}>
                    <View>
                      <Text style={styles.titleOfModal(fontSize)}>
                        {props?.requiredCountWorkflow > 0
                          ? 'Required Steps Exist'
                          : 'Open Steps Remaining'}
                      </Text>
                    </View>
                    <View>
                      <TouchableOpacity onPress={props.onClose}>
                        <CloseIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
            <StepTableComponent tableData={props?.workflowStepType} />
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'center', // centers items in the row
                      alignItems: 'center',
                      marginTop: 10,
                      paddingHorizontal: 10,
                      gap: 20
                    }}>
                    <View style={styles.remainSteps}>
                        <TouchableOpacity
                          disabled={props?.requiredCountWorkflow === null}
                          onPress={() => {
                            const isRequiredZero = props?.requiredCountWorkflow === 0;
                            const isAllChecked = props?.allStepsChecked;
 
                            const isSingleCheckRequired = isRequiredZero
                              ? props?.isAllRequiredStepsAreDone
                                  : props?.requiredCountWorkflow > 0
                                  ? props?.isAllRequiredStepsAreDone
                                  : false;
                              const isSingleCheckRequired2 =
                                props?.requiredCountWorkflow > 0
                                  ? props?.isAllNonRequiredStepsAreDone
                                  : false;
                              props.viewRemaingOpenStepsFun(
                                isSingleCheckRequired,
                                props?.getIsReqWWID,
                                isAllChecked ? 'children' : 'single',
                                !isAllChecked ? isSingleCheckRequired2 : undefined
                              );
                        props.onClose(); // TODO: rename this function to something clearer
                      }}
                      style={styles.remainStepsSub}>
                      <Text style={styles.cancelTxt(fontSize)}>{props?.requiredCountWorkflow > 0 ?  'View Required Steps' : "View Open Steps"}</Text>
                    </TouchableOpacity>
                  </View>
 
  {/* Show Confirm only if requiredCountWorkflow === 0 */}
                      {props?.requiredCountWorkflow === 0 && (
                        <TouchableOpacity
                          onPress={async () => {
                            await props?.forciblyCompletes(props?.getIsReqWWID);
                            props?.onClose();
                          }}
                          // style={{ marginLeft: 10 }} // Add spacing between buttons
                        >
                          <View style={styles.confirmNoBlur}>
                            <Text style={styles.cancelTxt(fontSize)}>Confirm</Text>
                            <Icon
                              name={IconNames.SAVE}
                              size={increaseIconSize(FontsValues.SMALL, iconSize)}
                              color={Colors.INBLACK}
                              style={styles.confirmIconStyles}
                            />
                          </View>
                        </TouchableOpacity>
                    )}
                </View>
              </View>
            {/* </TouchableWithoutFeedback> */}
          </View>
        {/* </TouchableOpacity> */}
      </Modal>
    </View>
  );
};
 
export default RequiredStepsExistModal;
 
const styles = StyleSheet.create({
  confirmNoBlurTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  confirmNoBlur: {
    height: 30,
    width: WINDOWWIDTH * 0.3,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: 'center'
    // backgroundColor: Colors.E9EBEC,
  },
  confirmIconStyles: { left: 5, marginTop: 2 },
  confirmText: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    // color: Colors.G979797,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  confirmSub: {
    height: 30,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: 'center'
    // backgroundColor: Colors.E9EBEC,
  },
  closeIcon: { marginTop: 2, marginLeft: 4 },
  cancelTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  cancelModalSub: {
    height: 30,
    width: '90%',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: 'center',
  },
  concelModal: {
    width: '90%',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // alignSelf:'center'
  },
  remainStepsTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.INBLACK,
  }),
 
  remainStepsTxt2: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.G979797,
  }),
 
  remainStepsSub: {
    height: 30,
    //  width: (WINDOWWIDTH * 40) / 100,
    //  paddingHorizontal:20,
    borderWidth: 1,
    // width: WINDOWWIDTH * 0.25,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderBottomColor: Colors.gray4,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    // marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: alignProps.ITEMSCENTER,
    paddingHorizontal: 10
  },
  remainSteps: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  titleOfModal: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.5,
    color: Colors.white,
  }),
});
 
import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
} from 'react-native';
import {CustomerModalStyles} from '../../workorder/modals/customermodal/CustomerModalStyles';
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
import {WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {HandleModeChange} from '../../../utils/OrientationChange';
const Close = '../../../assets/Images/CloseOverlay.png';

const RequiredStepsExistAllModal = ({...props}) => {
  const {fontSize, iconSize} = useFontSize();

  const orientation = HandleModeChange();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <TouchableOpacity
          style={CustomerModalStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CustomerModalStyles.newView(orientation)}>
                <View>
                  <View>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        padding: 5,
                      }}>
                      <View>
                        <Text style={styles.titleOfModal(fontSize)}>
                          {props?.requiredCount > 0
                            ? 'Required Steps Exist'
                            : 'Open Steps Remaining'}
                        </Text>
                      </View>
                      <View>
                        <TouchableOpacity onPress={props.props}>
                          <Image
                            source={require(Close)}
                            resizeMode={AttachmentDimensions.RESIZEMODE}
                            style={{height: 23, width: 23}}
                            // style={CustomerModalStyles.closestepsIcon(
                            //   iconSize,
                            // )}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  <View>
                    <View style={styles.remainSteps}>
                      {props?.requiredCount === 0 &&
                      props?.nonRequiredCount === 0 ? (
                        <View style={styles.remainStepsSub}>
                          <Text style={styles.remainStepsTxt2(fontSize)}>
                            View Remaining Open Steps
                          </Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            !props?.isAllStepsChecked
                              ? props.viewRemaingOpenStepsFun(true, 0, 'all')
                              : props.viewRemaingOpenStepsFun(false, 0, 'all');
                            props.props();
                          }}>
                          <View style={styles.remainStepsSub}>
                            <Text style={styles.remainStepsTxt(fontSize)}>
                              View Remaining Open Steps
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  <View>
                    <View style={styles.concelModal}>
                      <TouchableOpacity onPress={props.props}>
                        <View style={styles.cancelModalSub}>
                          <Text style={styles.cancelTxt(fontSize)}>Cancel</Text>
                          <Icon
                            name={IconNames.CLOSE}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            color={Colors.INBLACK}
                            style={styles.closeIcon}
                          />
                        </View>
                      </TouchableOpacity>
                      {props?.requiredCount === 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            props?.forciblyCompletesAll(
                              props?.wflows,
                              props?.work_order_id,
                              props?.status,
                            );
                          }}>
                          <View style={styles.confirmNoBlur}>
                            <Text style={styles.confirmNoBlurTxt(fontSize)}>
                              Confirm
                            </Text>
                            <Icon
                              name={IconNames.SAVE}
                              size={increaseIconSize(
                                IconSizes.VERYSMALL,
                                iconSize,
                              )}
                              color={Colors.INBLACK}
                              style={styles.confirmIconStyles}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.confirmSub}>
                          <Text style={styles.confirmText(fontSize)}>
                            Confirm
                          </Text>
                          <Icon
                            name={IconNames.SAVE}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            color={Colors.G979797}
                            style={styles.confirmIconStyles}
                          />
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default RequiredStepsExistAllModal;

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
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  confirmIconStyles: {left: 5, marginTop: 2},
  confirmText: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.G979797,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  confirmSub: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  closeIcon: {marginTop: 2, marginLeft: 4},
  cancelTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  cancelModalSub: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.E9EBEC,
  },
  concelModal: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  remainStepsTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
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
    width: (WINDOWWIDTH * 62) / 100,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderBottomColor: Colors.gray4,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.E9EBEC,
  },
  remainSteps: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  titleOfModal: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    letterSpacing: 0.5,
    color: Colors.black,
    paddingHorizontal: 5,
  }),
});

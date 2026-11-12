import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
} from 'react-native';
import {theme} from '../../../theme';
import {
  AttachmentDimensions,
  FlexProps,
  JustifyContentProps,
  ModalPositions,
  alignProps,
} from '../../../utils/Values';
import {BOTTOM_TAB_NAVIGATION, WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {StatusChangeAlertStyles} from '../../workorder/modals/customermodal/StatusChangeAlertStyles';
import {SubNavigation} from '../../../navigation/SubNavigation';
const Close = '../../../assets/Images/CloseOverlay.png';
import {useNavigation} from '@react-navigation/native';
import {
  saveUserInLocalStorageAsync,
} from '../../../services/LocalStorage';
import {useFontSize} from '../../../components/FontSizeContext';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';

const StatusChangeAlert = ({...props}) => {
  const navigation = useNavigation();
  const {fontSize, iconSize} = useFontSize();

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_status_change_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_status_change_backdrop}
          style={StatusChangeAlertStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={StatusChangeAlertStyles.viewAlign1}>
                <View style={StatusChangeAlertStyles.viewAlign2}>
                  <View style={StatusChangeAlertStyles.viewAlign3}>
                    <View style={[StatusChangeAlertStyles.fisrtView, styles.titleShrink]}>
                      <View style={styles.titleShrink}>
                        <Text style={styles.titleOfModal(fontSize)}>
                          Status Change:{' '}
                          {props?.prvS || props?.jobStatus}
                        </Text>
                      </View>
                    </View>

                    <View>
                      <Pressable
                        testID={workflow_modal_test_ids.workflow_status_change_close}
                        accessible={true}
                        accessibilityLabel={workflow_modal_test_ids.workflow_status_change_close}
                        onPress={props?.props}>
                        <Image
                          source={require(Close)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={StatusChangeAlertStyles.closestepsIcon(
                            iconSize,
                          )}
                        />
                      </Pressable>
                    </View>
                  </View>

                  <View>
                    <View style={styles.remainSteps}>
                      <Pressable
                        testID={workflow_modal_test_ids.workflow_status_change_return_home}
                        accessible={true}
                        accessibilityLabel={workflow_modal_test_ids.workflow_status_change_return_home}
                        onPress={async () => {
                          SubNavigation({
                            to: BOTTOM_TAB_NAVIGATION,
                            params: '',
                            navigation: navigation,
                          });
                          await saveUserInLocalStorageAsync(
                            false,
                            'GOBACKHOME',
                          );
                        }}>
                        <View style={styles.remainStepsSub}>
                          <Text style={styles.remainStepsTxt(fontSize)}>
                            Return to Home Screen
                          </Text>
                        </View>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default StatusChangeAlert;

const styles = StyleSheet.create({
  confirmNoBlurTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: theme.fontFamily.medium,
  },
  confirmNoBlur: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.INBLACK,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  confirmIconStyles: {left: 5, marginTop: 2},
  confirmText: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.G979797,
    fontFamily: theme.fontFamily.medium,
  },
  confirmSub: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.AEAEAE,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  closeIcon: {marginTop: 2, marginLeft: 4},
  cancelTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: theme.fontFamily.medium,
  },
  cancelModalSub: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderColor: Colors.INBLACK,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  concelModal: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  remainStepsTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: Colors.INBLACK,
  }),
  remainStepsSub: {
    minHeight: 33,
    width: (WINDOWWIDTH * 55) / 100,
    borderWidth: 1,
    borderColor: Colors.INBLACK,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  remainSteps: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  // Lets a long status name wrap instead of pushing the close icon off.
  titleShrink: {flexShrink: 1},
  titleOfModal: fontSize => ({
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.black,
    letterSpacing: 0.5,
    color: Colors.black,
  }),
});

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
} from '../../../utils/Values';
import {BOTTOM_TAB_NAVIGATION, WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {updateAllStepCompleteAsOne} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {StatusChangeAlertStyles} from '../../workorder/modals/customermodal/StatusChangeAlertStyles';
import {SubNavigation} from '../../../navigation/SubNavigation';
const Close = '../../../assets/Images/CloseOverlay.png';
import {useNavigation} from '@react-navigation/native';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../services/LocalStorage';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';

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
        <TouchableOpacity
          style={StatusChangeAlertStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={StatusChangeAlertStyles.viewAlign1}>
                <View style={StatusChangeAlertStyles.viewAlign2}>
                  <View style={StatusChangeAlertStyles.viewAlign3}>
                    <View style={StatusChangeAlertStyles.fisrtView}>
                      <View>
                        <Text style={styles.titleOfModal(fontSize)}>
                          Status Change:{' '}
                          {props?.prvS || props?.params?.jobStatus}
                        </Text>
                      </View>
                    </View>

                    <View>
                      <TouchableOpacity onPress={props?.props}>
                        <Image
                          source={require(Close)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={StatusChangeAlertStyles.closestepsIcon(
                            iconSize,
                          )}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View>
                    <View style={styles.remainSteps}>
                      <TouchableOpacity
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
                      </TouchableOpacity>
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

export default StatusChangeAlert;

const styles = StyleSheet.create({
  confirmNoBlurTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: 15,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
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
    fontSize: 15,
    letterSpacing: 0.5,
    color: Colors.G979797,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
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
    fontSize: 15,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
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
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.INBLACK,
  }),
  remainStepsSub: {
    height: 33,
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
  titleOfModal: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    letterSpacing: 0.5,
    color: Colors.black,
  }),
});

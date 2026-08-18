import React from 'react';
import {
  View,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CustomText from '../atoms/CustomText';
import Colors from '../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {WINDOWHEIGHT} from '../../utils/constants';
import {UpdateAppModal} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {settings_modal_test_ids} from '../../utils/AutomationTestId';

const UpdateModal = ({handleUpdateModal, handleModal}) => {
  const {fontSize, iconSize} = useFontSize();

  return (
    <View>
      <Modal animationType="slide" transparent={true} visible={handleModal} supportedOrientations={['portrait', 'landscape']}>
        <Pressable
          testID={settings_modal_test_ids.app_update_modal_backdrop}
          accessible={true}
          accessibilityLabel={settings_modal_test_ids.app_update_modal_backdrop}
          onPress={handleUpdateModal}
          style={styles.mainView}>
          <View>
            <TouchableWithoutFeedback style={styles.AppUpdatemodalView}>
              <View style={styles.AppUpdatemodalView}>
                <View style={styles.modalHeight}>
                  <View style={styles.iconTxtView}>
                    <View style={styles.txtView}>
                      <CustomText
                        txtStyle={styles.updatetxt(fontSize)}
                        text="Update App"
                      />
                    </View>

                    <View style={styles.iconViewupdate}>
                      <Icon
                        testID={settings_modal_test_ids.app_update_modal_close}
                        accessible={true}
                        accessibilityLabel={settings_modal_test_ids.app_update_modal_close}
                        name="close"
                        size={increaseIconSize(IconSizes.ICONSIZE14, iconSize)}
                        color={'black'}
                        onPress={handleUpdateModal}
                        style={styles.iconNewView}
                      />
                    </View>
                  </View>
                  <View style={styles.tickView}>
                    <Icon
                      name="checkmark-done-outline"
                      size={increaseIconSize(IconSizes.EXTRALARGE, iconSize)}
                      color={Colors.shadow}
                    />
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

export default UpdateModal;
const styles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  AppUpdatemodalView: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    marginTop: UpdateAppModal.MARGINTOP,
    height: UpdateAppModal.HEIGHT,
    width: UpdateAppModal.WIDTH,
  },
  iconView: {marginTop: 13, marginRight: 10},
  iconViewupdate: {
    marginTop: 13,
    marginRight: 10,
    backgroundColor: '#d2d6d3',
    height: 20,
    width: 20,
    borderRadius: 10,
  },
  tickView: {alignSelf: 'center', justifyContent: 'center'},
  updatetxt: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    color: Colors.shadow,
    marginTop: 10,
    marginHorizontal: 5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  txtView: {paddingHorizontal: '30%'},
  iconTxtView: {
    flex: 1,
    flexDirection: 'row',
  },
  modalHeight: {
    height: (WINDOWHEIGHT * 20) / 100,
  },
  iconNewView: {justifyContent: 'center', alignSelf: 'center', marginTop: 2},
});

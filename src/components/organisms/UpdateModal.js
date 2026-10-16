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
import {theme} from '../../theme';

import {WINDOWHEIGHT} from '../../utils/constants';
import {UpdateAppModal} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {settings_modal_test_ids} from '../../utils/AutomationTestId';

const UpdateModal = ({handleUpdateModal, handleModal}) => {
  const {fontSize} = useFontSize();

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
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                      />
                    </View>

                    <View style={styles.iconViewupdate}>
                      <Icon
                        testID={settings_modal_test_ids.app_update_modal_close}
                        accessible={true}
                        accessibilityLabel={settings_modal_test_ids.app_update_modal_close}
                        name="close"
                        size={theme.iconSize.px14}
                        color={'black'}
                        onPress={handleUpdateModal}
                        style={styles.iconNewView}
                      />
                    </View>
                  </View>
                  <View style={styles.tickView}>
                    <Icon
                      name="checkmark-done-outline"
                      size={theme.iconSize.giant}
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
    minHeight: UpdateAppModal.HEIGHT,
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
    fontSize: theme.fontSize.xl,
    color: Colors.shadow,
    marginTop: 10,
    marginHorizontal: 5,
    fontFamily: theme.fontFamily.bold,
  }),
  txtView: {paddingHorizontal: '30%'},
  iconTxtView: {
    flex: 1,
    flexDirection: 'row',
  },
  modalHeight: {
    minHeight: (WINDOWHEIGHT * 20) / 100,
  },
  iconNewView: {justifyContent: 'center', alignSelf: 'center', marginTop: 2},
});

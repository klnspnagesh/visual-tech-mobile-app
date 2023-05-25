import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CustomText from '../atoms/CustomText';
import Colors from '../../utils/Colors';
import {
    FontsFamily,
    FontsValues,
    IconSizes,
  } from '../../utils/Values';

const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

const UpdateModal = ({handleUpdateModal, handleModal}) => {
  return (
    <View>
      <Modal animationType="slide" transparent={true} visible={handleModal}>
        <TouchableOpacity onPress={handleUpdateModal} style={styles.mainView}>
          <View>
            <TouchableWithoutFeedback style={styles.AppUpdatemodalView}>
              <View style={styles.AppUpdatemodalView}>
                <View style={styles.modalHeight}>
                  <View style={styles.iconTxtView}>
                    <View style={styles.txtView}>
                      <CustomText
                        txtStyle={styles.updatetxt}
                        text="Update App"
                      />
                    </View>

                    <View style={styles.iconView}>
                      <Icon
                        name="close-circle-outline"
                        size={IconSizes.SMALL}
                        color={'#Colors.shadow'}
                        onPress={handleUpdateModal}
                      />
                    </View>
                  </View>
                  <View style={styles.tickView}>
                    <Icon
                      name="checkmark-done-outline"
                      size={IconSizes.EXTRALARGE}
                      color={Colors.shadow}
                    />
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
    marginTop: (windowHeight * 70) / 100,
    height: (windowHeight * 30) / 100,
    width: windowWidth,
  },
  iconView: {marginTop: 13, marginRight: 10},
  tickView: {alignSelf: 'center', justifyContent: 'center'},
  updatetxt: {
    fontSize: FontsValues.SEMILARGE,
    color: Colors.shadow,
    marginTop: 10,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  txtView: {paddingHorizontal: '30%'},
  iconTxtView: {
    flex: 1,
    flexDirection: 'row',
  },
  modalHeight: {
    height: (windowHeight * 20) / 100,
  },
});

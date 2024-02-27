import React, {useState} from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import CustomText from '../atoms/CustomText';
import CustomButton from '../atoms/CustomButton';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {
  ChangePswdModal,
  FontsFamily,
  LettersSpacing,
  increaseFontSize,
  paddingValues,
  updateFontsValues,
  FontsValues,
} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';

const TextManagerModal = ({handlePswdModal, handleModal, navigation, when}) => {
  const handleIncrease = async () => {
    const updatedValues = {};
    for (const key in FontsValues) {
      updatedValues[key] = FontsValues[key] + 2;
    }
    await saveUserInLocalStorageAsync(updatedValues, 'FontValues');
    updateFontsValues(updatedValues); // Call the function to update FontsValues
  };

  const handleDecrease = async () => {
    // Update font size here
    const updatedValues = {};
    for (const key in FontsValues) {
      updatedValues[key] = FontsValues[key] - 2;
    }
    await saveUserInLocalStorageAsync(updatedValues, 'FontValues');
    updateFontsValues(updatedValues);
  };

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity onPress={handlePswdModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View style={styles.headerView}>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={'Adjust Icon/Text'}
                  />
                  <View style={styles.iconViewupdate}>
                    <Icon
                      name="close"
                      size={14}
                      color={'black'}
                      onPress={handlePswdModal}
                      style={styles.iconNewView}
                    />
                  </View>
                </View>
                <View style={styles.viewTxt}>
                  <CustomText
                    txtStyle={styles.textdesc}
                    text={'Change Text Size'}
                  />
                </View>

                <View>
                  <CustomButton
                    btnStyle={styles.customButton}
                    text={'Increasse'}
                    textStyle={styles.buttonText}
                    onClick={handleIncrease}
                  />
                </View>
                <View>
                  <CustomButton
                    btnStyle={styles.customButton}
                    text={'Decrease'}
                    textStyle={styles.buttonText}
                    onClick={handleDecrease}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default TextManagerModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 5,
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),
  pswdmodalView: {
    margin: 20,
    backgroundColor: Colors.white,
    height: ChangePswdModal.HEIGHT,
    width: ChangePswdModal.WIDTH,
    borderRadius: 10,
  },
  textdesc: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    padding: paddingValues.PADDING_10,
  },
  headerView: {
    flexDirection: 'row',
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customButton: {
    width: '90%',
    alignSelf: 'center',
    backgroundColor: Colors.blue7,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  buttonText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: 'uppercase',
  },
  iconViewupdate: {
    backgroundColor: '#d2d6d3',
    height: 20,
    width: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

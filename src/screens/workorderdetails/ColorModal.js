import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Text,
} from 'react-native';
import Colors from '../../utils/Colors';
import {FontsFamily, FontsValues, LettersSpacing,paddingValues,alignProps, FlexProps,JustifyContentProps} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import { WINDOWWIDTH } from '../../utils/constants';



const ColorModal = ({handlecolorModal, handleCloseModal}) => {
  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleCloseModal}>
        <TouchableOpacity onPress={handlecolorModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={Strings.CATEGORYCREATION}
                  />
                </View>
                <View style={styles.viewTxt}>
                  <View style={styles.tagNameView}>
                    <Text style={styles.tagNameTxt}>
                      {Strings.TAGNAME}
                    </Text>
                  </View>

                  <View
                    style={styles.txtinpt}>
                    <CustomTextInput
                      style={styles.inptstyle}
                    />
                  </View>
                  <View style={styles.tagNameView}>
                    <Text style={styles.tagNameTxt}>
                      {Strings.TAGCOLOR}
                    </Text>
                  </View>

                  <View
                    style={styles.txtinpt}>
                    <CustomTextInput
                      style={styles.inptstyle}
                    />
                  </View>
                  <View
                    style={styles.buttons}>
                    <CustomButton
                      btnStyle={styles.customButton}
                      text={Strings.SAVE}
                      textStyle={styles.buttonText}
                    />
                    <CustomButton
                      btnStyle={styles.customButton2}
                      text={Strings.CANCEL}
                      textStyle={styles.buttonText2}
                      onClick={handlecolorModal}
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

export default ColorModal;
const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: FontsValues.SEMIMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 10,
    paddingHorizontal: 10,
    textAlign: 'center',
  },
  pswdmodalView: {
    margin: 20,
    backgroundColor: Colors.white,
    height: 220,
    width: (WINDOWWIDTH * 90) / 100,
    borderRadius: 10,
  },
  textdesc: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    padding: paddingValues.PADDING_10,
  },
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  customButton: {
    marginTop: 10,
    width: '40%',
    alignSelf: 'center',
    backgroundColor: Colors.black3,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  customButton2: {
    marginTop: 10,
    width: '40%',
    alignSelf: 'center',
    backgroundColor: Colors.white,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor:Colors.black3,
    borderWidth:1,
  },
  buttonText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: 'uppercase',
  },
  buttonText2: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: 'uppercase',
  },
  tagNameView:{paddingHorizontal: 8},
  tagNameTxt:{fontFamily: FontsFamily.SOFIAPROMEDIUM},
  txtinpt:{justifyContent:JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER},
  inptstyle:{
    marginTop: 4,
    height: 40,
    width: '95%',
    borderColor: Colors.shadow,
    borderWidth: 1,
    borderRadius: 5,
  },
  buttons:{
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
});

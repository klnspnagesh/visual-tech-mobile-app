import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Dimensions,
} from 'react-native';
import Colors from '../../utils/Colors';
import {FontsFamily, FontsValues, LettersSpacing} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import moment from 'moment';

const windowWidth = Dimensions.get('window').width;

const NotesHistoryModal = ({handleNotesHistoryModal, handleModal, params}) => {
  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity
          onPress={handleNotesHistoryModal}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View>
                  <View style={styles.close}>
                    <CustomText
                      txtStyle={styles.headertext}
                      text={Strings.NOTEHISTORY}
                    />
                    <TouchableOpacity onPress={handleNotesHistoryModal}>
                      <Image
                        source={require('../../assets/Images/close.png')}
                        style={styles.img}
                      />
                    </TouchableOpacity>
                  </View>

                  <View
                    style={styles.bothViews}>
                    <CustomText
                      txtStyle={styles.headertext}
                      text={params.owner}
                    />
                    <CustomText
                      txtStyle={styles.headertext}
                      text={moment(params.date_created).format('MM/DD/YYYY')}
                    />
                  </View>

                  <CustomText
                    txtStyle={styles.headertext}
                    text={params.content}
                  />
                </View>
                <View style={styles.viewTxt}>
                  <CustomText
                    txtStyle={styles.textdesc}
                    text={Strings.pswdtxt}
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

export default NotesHistoryModal;
const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: FontsValues.SEMIMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 5,
    paddingHorizontal: 10,
  },
  img: {
    height: 20,
    width: 20,
    marginTop: 10,
    marginRight: 8,
  },
  close: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pswdmodalView: {
    margin: 20,
    backgroundColor: Colors.white,
    height: '25%',
    width: (windowWidth * 98) / 100,
    borderRadius: 10,
  },
  textdesc: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    padding: 10,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bothViews:{
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

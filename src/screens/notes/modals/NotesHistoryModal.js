import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  Text,
  StyleSheet,
} from 'react-native';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  ImageDimensions,
  LettersSpacing,
  ModalPositions,
  YEARMONTHDATE,
  alignProps,
  increaseFontSize,
  increaseIconSize,
  paddingValues,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import moment from 'moment';
// import styles from './NoteDeleteModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import {WINDOWWIDTH} from '../../../utils/constants';
const CloseImg = '../../../assets/Images/close.png';

const NotesHistoryModal = ({
  handleNotesHistoryModal,
  handleModal,
  params,
  dateCreated,
}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={handleModal}>
      <View
        onPress={() => {
          handleNotesHistoryModal(!handleModal);
        }}
        style={styles.modalfirst}>
        <View style={styles.centeredView}>
          <View style={styles.pswdmodalView}>
            <ScrollView contentContainerStyle={styles.scrollViewContent}>
              <View style={styles.modalContent}>
                <View style={styles.close}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={Strings.NOTEHISTORY}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      handleNotesHistoryModal(!handleModal);
                    }}>
                    <Image
                      source={require(CloseImg)}
                      style={styles.img(iconSize)}
                    />
                  </TouchableOpacity>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                  <View style={styles.dateandtext}>
                    {/* <CustomText
                      txtStyle={{
                        fontsize: increaseFontSize(
                          FontsValues.SEMISMALL,
                          fontSize,
                        ),
                        fontfamily: FontsFamily.SOFIAPRO,
                      }}
                      text={moment(params?.created_date).format(
                        YEARMONTHDATE.MMDDYYYY,
                      )}
                    /> */}
                  </View>
                </View>
                {/* <View style={styles.bothViews}>
                  <View style={styles.dateandtext}>
                    <CustomText
                      txtStyle={styles.headertext3}
                      text={Strings.CREATED}
                    />
                    <CustomText
                      txtStyle={styles.headertext2}
                      text={moment(params?.created_date).format(
                        YEARMONTHDATE.MMDYYYYATHMM,
                      )}
                    />
                  </View>
                </View> */}
                <ScrollView>
                  <CustomText
                    txtStyle={styles.headertextnotes(fontSize)}
                    text={params?.notes}
                  />
                </ScrollView>
                <ScrollView style={styles.contentScrollView}>
                  <CustomText
                    txtStyle={styles.contentheadertext(fontSize)}
                    text={params?.content}
                  />
                </ScrollView>
              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
};
export default NotesHistoryModal;
const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  modalContent: {
    backgroundColor: Colors.white,
    height: 200,
    width: (WINDOWWIDTH * 90) / 100,
    borderRadius: 10,
  },
  centeredView: {
    flex: 1,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  close: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  pswdmodalView: {
    // flex: 1,
    backgroundColor: Colors.white,
    // maxHeight: '30%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    width: '100%',
    // width: '95%',
  },
  contentheadertext: fontSize => ({paddingHorizontal: 5}),
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: paddingValues.PADDING_10,
    paddingHorizontal: 20,
  }),
  headertextnotes: fontSize => ({paddingHorizontal: 20}),
  img: iconSize => ({
    height: increaseIconSize(ImageDimensions.HEIGHTSALL, iconSize),
    width: increaseIconSize(ImageDimensions.WIDTHSMALL, iconSize),
    marginTop: 12,
    marginRight: 10,
  }),
});

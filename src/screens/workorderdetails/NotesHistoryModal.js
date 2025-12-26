import React from 'react';
import {
  View,
  Modal,
  StyleSheet,
  Image,
  ScrollView,
  Pressable,
} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  LettersSpacing,
  alignProps,
  JustifyContentProps,
  MMDDYYYY,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import moment from 'moment';
import {useFontSize} from '../../components/FontSizeContext';

const NotesHistoryModal = ({handleNotesHistoryModal, handleModal, params}) => {
  const {fontSize, iconSize} = useFontSize();

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={handleModal}>
      <View onPress={handleNotesHistoryModal} style={styles.modalfirst}>
        <View style={styles.centeredView}>
          <View style={styles.pswdmodalView}>
            <ScrollView contentContainerStyle={styles.scrollViewContent}>
              <View style={styles.modalContent}>
                <View style={styles.close}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={Strings.NOTEHISTORY}
                  />
                  <Pressable onPress={handleNotesHistoryModal}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Image
                      source={require('../../assets/Images/close.png')}
                      style={styles.img(iconSize)}
                    />
                  </Pressable>
                </View>

                <View style={styles.bothViews}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={params.owner}
                  />
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={moment(params.date_created).format(MMDDYYYY)}
                  />
                </View>

                <ScrollView style={styles.contentScrollView}>
                  <CustomText
                    txtStyle={styles.contentheadertext(fontSize)}
                    text={params.content}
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

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 5,
    paddingHorizontal: 10,
  }),
  contentheadertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black3,
    paddingTop: 5,
    paddingHorizontal: 10,
  }),
  img: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginTop: 10,
    marginRight: 20,
  }),
  close: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  pswdmodalView: {
    backgroundColor: Colors.white,
    width: '90%',
    maxHeight: '90%',
    borderRadius: 10,
  },
  scrollViewContent: {
    flexGrow: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderRadius: 10,
  },
  modalContent: {
    width: 370,
    backgroundColor: Colors.white,
    height: 200,
    borderRadius: 40,
  },
  bothViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginBottom: 10,
  },
  contentScrollView: {
    flex: 1,
  },
});

export default NotesHistoryModal;

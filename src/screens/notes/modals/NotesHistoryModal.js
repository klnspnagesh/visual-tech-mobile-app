import React from 'react';
// import {
  // View,
  // Modal,
  // Image,
  // ScrollView,
  // StyleSheet,
  // Pressable
// } from 'react-native';
import {
  View,
  Modal,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {theme} from '../../../theme';
import {
  FlexProps,
  ImageDimensions,
  ModalPositions,
  alignProps,
  scaleIconBox,
  paddingValues,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import ModalHeader from '../../../components/molecules/ModalHeader';
import {useFontSize} from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import {WINDOWWIDTH} from '../../../utils/constants';
import {notes_test_ids} from '../../../utils/AutomationTestId';
const CloseImg = '../../../assets/Images/close.png';

const NotesHistoryModal = ({
  handleNotesHistoryModal,
  handleModal,
  params,
  dateCreated,
}) => {
  // const {fontSize, iconSize} = useFontSize();
  const {fontSize} = useFontSize();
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
                <ModalHeader
                  title={Strings.NOTEHISTORY}
                  onClose={() => {
                    handleNotesHistoryModal(!handleModal);
                  }}
                  closeTestID={notes_test_ids.notes_history_modal_close}
                  closeIcon={
                    <Image
                      source={require(CloseImg)}
                      style={styles.headerCloseImg}
                    />
                  }
                  inset={0}
                  radius={10}
                />
                {/* <View style={styles.close}> */}
                {/*   <CustomText */}
                {/*     txtStyle={styles.headertext(fontSize)} */}
                {/*     text={Strings.NOTEHISTORY} */}
                {/*   /> */}
                {/*   <Pressable */}
                {/*     testID={notes_test_ids.notes_history_modal_close} */}
                {/*     accessible={true} */}
                {/*     accessibilityLabel={notes_test_ids.notes_history_modal_close} */}
                {/*     onPress={() => { */}
                {/*       handleNotesHistoryModal(!handleModal); */}
                {/*     }}> */}
                {/*     <Image */}
                {/*       source={require(CloseImg)} */}
                {/*       style={styles.img(iconSize)} */}
                {/*     /> */}
                {/*   </Pressable> */}
                {/* </View> */}
                <View style={{alignItems: 'flex-end'}}>
                  <View style={styles.dateandtext}>
                  </View>
                </View>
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
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    // The title only has top padding; balance it so the bar isn't tight below.
    paddingBottom: paddingValues.PADDING_10,
  },
  pswdmodalView: {
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    width: '100%',
  },
  contentheadertext: fontSize => ({paddingHorizontal: 5}),
  headertext: fontSize => ({
    fontSize: theme.fontSize.base,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    paddingTop: paddingValues.PADDING_10,
    paddingHorizontal: 20,
  }),
  headertextnotes: fontSize => ({paddingHorizontal: 20}),
  img: iconSize => ({
    height: scaleIconBox(ImageDimensions.HEIGHTSALL),
    width: scaleIconBox(ImageDimensions.WIDTHSMALL),
    marginTop: 12,
    marginRight: 10,
  }),
  // Close image inside the shared ModalHeader (the bar handles the spacing).
  headerCloseImg: {
    height: scaleIconBox(ImageDimensions.HEIGHTSALL),
    width: scaleIconBox(ImageDimensions.WIDTHSMALL),
  },
});

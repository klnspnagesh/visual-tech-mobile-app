import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {NoteCannotBeSavedModalStyles} from './NoteCannotBeSavedModalStyles';
import {theme} from '../../../theme';
import {
  IconNames,
  ModalPositions,
  scaleIconBox,
} from '../../../utils/Values';
// import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import {notes_test_ids} from '../../../utils/AutomationTestId';
// import Colors from '../../../utils/Colors';
import ModalHeader from '../../../components/molecules/ModalHeader';

const NoteCannotBeSavedModal = ({...props}) => {
  const {fontSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <Pressable
          testID={notes_test_ids.note_cannot_saved_backdrop}
          accessible={true}
          accessibilityLabel={notes_test_ids.note_cannot_saved_backdrop}
          style={NoteCannotBeSavedModalStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={NoteCannotBeSavedModalStyles.modalView}>
                {/* <View style={NoteCannotBeSavedModalStyles.ImageGalleryView}> */}
                {/* <View */}
                  {/* style={[ */}
                    {/* NoteCannotBeSavedModalStyles.ImageGalleryView, */}
                    {/* styles.header, */}
                  {/* ]}> */}
                  {/* <View style={NoteCannotBeSavedModalStyles.fisrtView}> */}
                    {/* <View style={{flexShrink: 1}}> */}
                      {/* <CustomText */}
                        {/* // txtStyle={NoteCannotBeSavedModalStyles.ImageGallerytxt( */}
                        {/* //   fontSize, */}
                        {/* // )} */}
                        {/* txtStyle={[ */}
                          {/* NoteCannotBeSavedModalStyles.ImageGallerytxt(fontSize), */}
                          {/* styles.headerText, */}
                        {/* ]} */}
                        {/* text={Strings.NOTECANNOTBESAVED} */}
                      {/* /> */}
                    {/* </View> */}
                    {/* <Pressable */}
                      {/* testID={notes_test_ids.note_cannot_saved_close} */}
                      {/* accessible={true} */}
                      {/* accessibilityLabel={notes_test_ids.note_cannot_saved_close} */}
                      {/* onPress={props.props}> */}
                      {/* <View> */}
                        {/* <Image */}
                          {/* source={require('../../../assets/Images/CloseOverlay.png')} */}
                          {/* style={{ */}
                            {/* height: scaleIconBox(theme.iconSize.sm), */}
                            {/* width: scaleIconBox(theme.iconSize.sm), */}
                          {/* }} */}
                        {/* /> */}
                      {/* </View> */}
                    {/* </Pressable> */}
                  {/* </View> */}
                {/* </View> */}
                <ModalHeader
                  title={Strings.NOTECANNOTBESAVED}
                  numberOfLines={2}
                  onClose={props.props}
                  closeTestID={notes_test_ids.note_cannot_saved_close}
                  closeIcon={
                    <Image
                      source={require('../../../assets/Images/CloseOverlay.png')}
                      style={{
                        height: scaleIconBox(theme.iconSize.sm),
                        width: scaleIconBox(theme.iconSize.sm),
                      }}
                    />
                  }
                  radius={8}
                  style={styles.modalHeaderBar}
                />

                <View>
                  <Text
                    style={NoteCannotBeSavedModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {Strings.NOTECONNOTBESAVEDDESC1}
                  </Text>
                  <Text
                    style={NoteCannotBeSavedModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {Strings.NOTECONNOTBESAVEDDESC2}
                  </Text>
                  <Text
                    style={NoteCannotBeSavedModalStyles.custdescTxtStyle3(
                      fontSize,
                    )}>
                    {Strings.NOTECONNOTBESAVEDDESC3}
                  </Text>
                </View>
                <View>
                  <View style={NoteCannotBeSavedModalStyles.iconTop}>
                    <View style={NoteCannotBeSavedModalStyles.button1}>
                      <Pressable
                        testID={notes_test_ids.note_cannot_saved_discard}
                        accessible={true}
                        accessibilityLabel={notes_test_ids.note_cannot_saved_discard}
                      >
                        <View
                          style={NoteCannotBeSavedModalStyles.buttonDiscard}>
                          <Text
                            style={NoteCannotBeSavedModalStyles.buttonDiscardText(
                              fontSize,
                            )}>
                            {Strings.DISCARD}
                          </Text>
                          <Icon
                            name={IconNames.TRASH}
                            size={theme.iconSize.sm}
                            style={NoteCannotBeSavedModalStyles.icon2}
                          />
                        </View>
                      </Pressable>
                      <Pressable
                        testID={notes_test_ids.note_cannot_saved_return}
                        accessible={true}
                        accessibilityLabel={notes_test_ids.note_cannot_saved_return}
                        onPress={props.props}>
                        <View style={NoteCannotBeSavedModalStyles.buttonReturn}>
                          <Text
                            style={NoteCannotBeSavedModalStyles.buttonReturnText(
                              fontSize,
                            )}>
                            {Strings.RETURNTONOTE}
                          </Text>
                          <Icon
                            name={IconNames.PENCIL}
                            size={theme.iconSize.px14}
                            style={NoteCannotBeSavedModalStyles.icon1}
                          />
                        </View>
                      </Pressable>
                    </View>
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

export default NoteCannotBeSavedModal;

const styles = StyleSheet.create({
  // Red header bar. modalView has no top/side padding, so the row already
  // runs edge to edge; only the colour, padding and top radius are added.
  header: {
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  modalHeaderBar: {
    marginBottom: 6,
  },
});

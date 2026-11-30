import React from 'react';
import {
  View,
  Text,
  Modal,
  Dimensions,
  Image,
  Pressable,
} from 'react-native';
import {theme} from '../../../theme';

import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import {BOTTOM_TAB_NAVIGATION} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { message_dialog_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const {width, height} = Dimensions.get('window');

const MessageDialog = ({isVisible, onClose, navigation}) => {
  const {fontSize} = useFontSize();
  const [techname, settechName] = React.useState('');
  const [techid, settechid] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const getUserFromStorage = React.useCallback(async () => {
    const name = useLoginDetailsStore.getState()?.[Strings.TECH_NAME];
    settechName(name);
    const id = useLoginDetailsStore.getState()?.[Strings.EMPID]

    settechid(id);
    const phonenbr = useLoginDetailsStore.getState()?.[Strings.PHONENBR];
    setPhone(phonenbr);
    const mail = useLoginDetailsStore.getState()?.[Strings.TECHEMAIL];
    setEmail(mail);
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);

  return (
    <Modal visible={isVisible} transparent animationType="slide" supportedOrientations={['portrait', 'landscape']}     >
      <View style={styles.mainView}>
        <View style={styles.messageDialog}>
          {/* Red header bar with the technician's name (moved up from the
              text column beside the avatar). */}
          <ModalHeader
            title={techname || Strings.MESSAGE}
            renameTitle={false}
            radius={5}
            style={styles.modalHeaderBar}
          />
          {/* <View style={styles.titleBar}> */}
          {/*   <Text style={styles.titleBarText}>{techname || Strings.MESSAGE}</Text> */}
          {/* </View> */}
          <View style={styles.hdrSubView}>
            {/* Header */}
            <View style={styles.redView} />
            <View style={styles.greenView} />
            <View style={styles.yellowView} />
          </View>
          <View style={styles.header} />

          {/* Content */}
          <View style={styles.content}>
            {/* Icon */}
            <View style={styles.techImg}>
              <Image
                source={require('../../../assets/Images/customerImg.png')}
                size={theme.iconSize.sm}
                color={Colors.shadow}
              />
            </View>

            {/* Text and buttons */}
            <View style={styles.textAndButtons}>
              {/* Header Text */}
              {/* <Text style={styles.headerText(fontSize)}>{techname}</Text> */}
              <View style={styles.spaceText}>
                {/* Body Text */}
                <Text style={styles.bodyText(fontSize)}>ID: #{techid}</Text>
                <Text style={styles.bodyText(fontSize)}>PHONE: {phone}</Text>
                <Text style={styles.bodyText(fontSize)}>E-MAIL: {email}</Text>
                <Text style={styles.bodyText(fontSize)}>Address: N/A</Text>
              </View>
              {/* Buttons */}
              <View style={styles.buttons}>
                {/* Left Button */}
                <Pressable
                  testID={message_dialog_test_ids.message_dialog_more_info}
                  accessible={true}
                  accessibilityLabel={message_dialog_test_ids.message_dialog_more_info}
                  style={styles.leftButton}>
                  <View style={styles.focusBorder} />
                  <View style={styles.buttonBackground}>
                    <Text style={styles.buttonText(fontSize)}>More info</Text>
                  </View>
                </Pressable>

                {/* Right Buttons */}
                <View style={styles.rightButtons}>
                  {/* Simple Button 1 */}
                  <Pressable
                    testID={message_dialog_test_ids.message_dialog_quick_chat}
                    accessible={true}
                    accessibilityLabel={message_dialog_test_ids.message_dialog_quick_chat}
                    onPress={() => {
                      navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                        screen: Strings.COMMUNICATION,
                      });
                      onClose(); // Close the modal
                    }}
                    style={styles.simpleButton}>
                    <Text style={styles.buttonText(fontSize)}>Quick chat</Text>
                  </Pressable>

                  {/* Simple Button 2 */}
                  <Pressable
                    testID={message_dialog_test_ids.message_dialog_ok}
                    accessible={true}
                    accessibilityLabel={message_dialog_test_ids.message_dialog_ok}
                    style={styles.simpleButton}
                    onPress={onClose}>
                    <Text style={styles.buttonText(fontSize)}>Ok</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = {
  mainView: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  hdrSubView: {flexDirection: 'row', paddingHorizontal: 20},
  redView: {
    height: 15,
    width: 15,
    marginTop: 10,
    borderRadius: 8,
    backgroundColor: 'red',
    marginRight: 10,
  },
  greenView: {
    height: 15,
    width: 15,
    marginTop: 10,
    borderRadius: 8,
    backgroundColor: 'green',
    marginRight: 10,
  },
  yellowView: {
    height: 15,
    width: 15,
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: 'yellow',
  },
  techImg: {
    justifyContent: 'center',
    alignContent: 'center',
    paddingHorizontal: 15,
    marginTop: 10,
  },
  spaceText: {marginBottom: 15, marginTop: -7},
  messageDialog: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    padding: 0,
    width: width - 20,
    maxWidth: 306,
    // height: height * 0.25,
    // minHeight so the header added above the stripes can't push the
    // buttons past the clipped bottom edge.
    minHeight: height * 0.25,
    backgroundColor: '#F2F2F2',
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: height * -0.05,
  },
  // Red header bar across the top of the card (messageDialog has no padding
  // and aligns children to flex-start, hence alignSelf stretch).
  titleBar: {
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  // ModalHeader override: the stripes sit right under the bar, no gap.
  modalHeaderBar: {
    marginBottom: 0,
  },
  titleBarText: {
    fontFamily: theme.fontFamily.bold,
    fontWeight: theme.fontWeight.bold,
    fontSize: theme.fontSize.lg,
    // color: Colors.modalHeaderText,
  },
  header: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    borderBottomWidth: 1,
    borderColor: '#D1D1D1',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 0,
    width: '100%',
    height: 'auto',
  },
  icon: {
    width: 64,
    height: 64,
    backgroundColor: 'your_icon_background_color',
  },
  textAndButtons: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    padding: 7,
    flex: 1,
  },
  headerText: fontSize => ({
    width: '100%',
    height: 32,
    fontFamily: theme.fontFamily.bold,
    fontWeight: theme.fontWeight.bold,
    fontSize: theme.fontSize.px13,
    lineHeight: 16,
    color: '#000000',
    marginTop: 3,
  }),
  bodyText: fontSize => ({
    width: '100%',
    height: 14,
    fontFamily: theme.fontFamily.regular,
    fontWeight: '500',
    fontSize: theme.fontSize.px11,
    lineHeight: 14,
    color: '#000000',
  }),
  buttons: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftButton: {
    position: 'relative',
    width: '30%', // Adjusted width
    height: 36,
  },
  focusBorder: {
    position: 'absolute',
    height: 28,
    left: -2,
    right: -2,
    top: 4,
    backgroundColor: '#97C3F3',
    borderRadius: 4,
  },
  buttonBackground: {
    height: 24,
    left: 0,
    right: 0,
    top: 6,
    backgroundColor: '#FFFFFF',
    border: '1px solid #87AFDA',
    borderRadius: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: fontSize => ({
    height: 16,
    textAlign: 'center',
    fontFamily: theme.fontFamily.medium,
    fontWeight: theme.fontWeight.medium,
    fontSize: theme.fontSize.px13,
    lineHeight: 16,
    color: '#000000',
  }),
  rightButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    width: '63%', // Adjusted width
    height: 36,
  },
  simpleButton: {
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    width: '50%', // Adjusted width
    height: 36,
    justifyContent: 'center',
  },
};

export default MessageDialog;

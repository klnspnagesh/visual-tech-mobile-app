import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Dimensions,
  Image,
} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import {BOTTOM_TAB_NAVIGATION, EMP_NAME} from '../../../utils/constants';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {useFontSize} from '../../../components/FontSizeContext';

const {width, height} = Dimensions.get('window');

const MessageDialog = ({isVisible, onClose, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [techname, settechName] = React.useState('');
  const [techid, settechid] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const getUserFromStorage = React.useCallback(async () => {
    const name = await getUserFromStorageAsync(EMP_NAME);
    settechName(name);
    const id = await getUserFromStorageAsync('EmpID');

    settechid(id);
    const phonenbr = await getUserFromStorageAsync('PHONENBR');
    setPhone(phonenbr);
    const mail = await getUserFromStorageAsync('EMAIL');
    setEmail(mail);
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);

  return (
    <Modal visible={isVisible} transparent animationType="slide" supportedOrientations={['portrait', 'landscape']}     >
      <View style={styles.mainView}>
        <View style={styles.messageDialog}>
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
                size={increaseIconSize(IconSizes.SMALL, iconSize)}
                color={Colors.shadow}
              />
            </View>

            {/* Text and buttons */}
            <View style={styles.textAndButtons}>
              {/* Header Text */}
              <Text style={styles.headerText(fontSize)}>{techname}</Text>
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
                <TouchableOpacity style={styles.leftButton}>
                  <View style={styles.focusBorder} />
                  <View style={styles.buttonBackground}>
                    <Text style={styles.buttonText(fontSize)}>More info</Text>
                  </View>
                </TouchableOpacity>

                {/* Right Buttons */}
                <View style={styles.rightButtons}>
                  {/* Simple Button 1 */}
                  <TouchableOpacity
                    onPress={() => {
                      navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                        screen: Strings.COMMUNICATION,
                      });
                      onClose(); // Close the modal
                    }}
                    style={styles.simpleButton}>
                    <Text style={styles.buttonText(fontSize)}>Quick chat</Text>
                  </TouchableOpacity>

                  {/* Simple Button 2 */}
                  <TouchableOpacity
                    style={styles.simpleButton}
                    onPress={onClose}>
                    <Text style={styles.buttonText(fontSize)}>Ok</Text>
                  </TouchableOpacity>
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
    width: width - 20, // Adjusted width for better visibility
    maxWidth: 306, // Maximum width for larger screens
    height: height * 0.25, // Adjusted height to show only the top 25%
    backgroundColor: '#F2F2F2',
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: height * -0.05,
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
    fontFamily: 'SF Pro Text',
    fontWeight: '700',
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    lineHeight: 16,
    color: '#000000',
    marginTop: 3,
  }),
  bodyText: fontSize => ({
    width: '100%',
    height: 14,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: '500',
    fontSize: increaseFontSize(FontsValues.MINISMALL, fontSize),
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
    // position: 'absolute',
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
    fontFamily: 'SF Pro Text',
    fontWeight: '500',
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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

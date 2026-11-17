import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  ScrollView,
} from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import { useGlobalSessionStore } from '../../store/globalStore';
import { forgot_password_test_ids } from '../../utils/AutomationTestId';
import ModalHeader from '../../components/molecules/ModalHeader';

const PasswordResetModal = ({visible, closeModal}) => {
    const logout = useGlobalSessionStore((state)=>state.logout)
  const handleLogout = async () => {
    closeModal();
    logout()
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={closeModal}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* <Text style={styles.title}>Password Reset</Text> */}
          <ModalHeader
            title="Password Reset"
            inset={10}
            radius={10}
          />
          {/* <View style={styles.header}> */}
          {/*   <Text style={[styles.title, styles.headerText]}>Password Reset</Text> */}
          {/* </View> */}
          {/* Scrolls once a large text size makes the message taller than
              the screen, so the button stays reachable. */}
          <ScrollView style={styles.body} bounces={false} alwaysBounceVertical={false}>
          <Text style={styles.message}>
            An email has been sent to the account associated with your request.
            If the account is valid, you should receive instructions to reset
            your password. Please check your Spam or Junk folder if it doesn't
            appear in your inbox.
          </Text>
          <Pressable
            testID={forgot_password_test_ids.return_to_login}
            accessible={true}
            accessibilityLabel={forgot_password_test_ids.return_to_login}
            style={styles.button}
            onPress={handleLogout}>
            <Text style={styles.buttonText}>Return to Login Screen</Text>
            <Image
              source={require('../../assets/Images/Sign_in_circle.png')}
              style={{width: 15, height: 15}}
            />
          </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default PasswordResetModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent background
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    backgroundColor: 'white',
    borderRadius: 10,
     padding: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5, // Adds shadow for Android
    alignItems: 'flex-start',
    maxHeight: '90%',
  },
  body: {
    alignSelf: 'stretch',
  },
  // Red header bar, pulled out over the card's padding (10 in modalContainer)
  // so it runs edge to edge. alignSelf stretch: the card aligns children to
  // flex-start.
  header: {
    alignSelf: 'stretch',
    marginTop: -10,
    marginHorizontal: -10,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  title: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    textAlign: 'left',
    color: Colors.black,
  },
  message: {
    fontSize: theme.fontSize.sm,
    color: '#555',
    textAlign: 'left',
    fontFamily:theme.fontFamily.medium,
    lineHeight: 20, // Adds better readability
  },
  button: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
     paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    // borderWidth: 0.2,
  
    marginTop:8,
     borderWidth: 1,
        borderColor: Colors.gray4,
        borderBottomWidth: 3,
  },
  buttonText: {
    flexShrink: 1,
    color: Colors.black2,
    fontSize: theme.fontSize.sm,
    marginRight: 5,
    fontFamily:theme.fontFamily.medium,
  },
});

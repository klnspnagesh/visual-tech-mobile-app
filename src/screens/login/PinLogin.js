import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  BackHandler,
} from 'react-native';
import {CodeField, Cursor} from 'react-native-confirmation-code-field';
import {SubNavigation} from '../../navigation/SubNavigation';
import {StackActions, useIsFocused} from '@react-navigation/native';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {useFontSize} from '../../components/FontSizeContext';
import {FontsValues, increaseFontSize} from '../../utils/Values';
import Strings from '../../utils/Strings';

const PinLogin = ({navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [value, setValue] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [isPinSet, setIsPinSet] = useState(false); // To check if PIN is already set
  const [storedPin, setStoredPin] = useState(''); // Store the previously entered PIN
  const [attempts, setAttempts] = useState(0); // Track number of incorrect attempts
  const [showNewPinMessage, setShowNewPinMessage] = useState(false); // To control
  const [errText, seterrTxt] = useState('Enter new passcode');
  // showing the message
  const [isLandscape, setIsLandscape] = useState(
    Dimensions.get('window').width > Dimensions.get('window').height,
  );
  const [storedUser, setStoredUser] = React.useState('');
  const [storedPswd, setStoredPswd] = React.useState('');
  const [storedCompanyId, setStoredCompanyId] = React.useState('');
  const [suberrText, setSubterrTxt] = useState('');

  const codeLength = 4;

  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const pswd = await getUserFromStorageAsync(Strings.PSWD);
      const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);
      setStoredPswd(pswd);
      setStoredCompanyId(company_Id);
      setStoredUser(user);
    };
    getUserId();
  }, []);

  // useEffect(() => {
  //   const handleOrientationChange = () => {
  //     setIsLandscape(
  //       Dimensions.get('window').width > Dimensions.get('window').height,
  //     );
  //   };

  //   Dimensions.addEventListener('change', handleOrientationChange);
  //   return () => {
  //     Dimensions.removeEventListener('change', handleOrientationChange);
  //   };
  // }, []);

  useEffect(() => {
    const handleOrientationChange = () => {
      setIsLandscape(
        Dimensions.get('window').width > Dimensions.get('window').height,
      );
    };

    // Add event listener
    const subscription = Dimensions.addEventListener(
      'change',
      handleOrientationChange,
    );

    // Cleanup function using the correct method
    return () => {
      subscription?.remove(); // Correct way to unsubscribe from Dimensions event
    };
  }, []);

  useEffect(() => {
    const backAction = () => {
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );
    return () => backHandler.remove();
  }, []);

  //   return (
  //     // Your JSX here
  //   );
  // };

  // Handle PIN entry and verification
  useEffect(() => {
    const handlePinVerification = async () => {
      if (value.length === codeLength) {
        if (!isPinSet) {
          // First time entering PIN, store it
          setStoredPin(value);
          setIsPinSet(true);
          seterrTxt('Verify your new passcode');

          setShowNewPinMessage(true);
          setValue(''); // Clear the input for verification
        } else {
          // Check if the entered PIN matches the stored PIN
          if (value === storedPin) {
            setIsVerified(true); // Mark as verified
            try {
              await saveUserInLocalStorageAsync(value, Strings.PASSCODE);
            } catch (error) {
              console.error('Error saving Pin to local storage:', error);
            }
            SubNavigation({
              to: 'Homepage',
              params: storedUser,
              navigation: navigation,
            });
          } else {
            setAttempts(prevAttempts => prevAttempts + 1); // Increment the incorrect attempt counter

            seterrTxt('Passcode did not match');
            setSubterrTxt('Please try again.');
            // Set timeout for 2 seconds (2000ms)
            setTimeout(() => {
              seterrTxt('Enter new passcode');
              setSubterrTxt('');
            }, 2000);

            setIsPinSet(false); // Reset PIN set flag, prompting the user to set a new PIN
            setValue('');
          }
        }
      }
    };

    handlePinVerification();
  }, [value]);

  // Clear the last entered character
  const handleDelete = () => {
    setValue(prev => prev.slice(0, -1)); // Remove the last character
  };

  // Reset PIN to allow the user to set a new PIN
  const handleSetNewPin = () => {
    seterrTxt('Enter new passcode');
    setIsPinSet(false); // Reset PIN set flag, prompting the user to set a new PIN
    setValue(''); // Clear the value input
    setShowNewPinMessage(false); // Hide the "Input new passcode" message
  };

  const renderCustomNumberPad = () => {
    const rows = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      [0], // The last row with only one number
    ];

    return (
      <View style={{marginTop: 5}}>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              // marginBottom: 10,
            }}>
            {row.map(num => (
              <TouchableOpacity
                key={num}
                style={{
                  width: 60,
                  height: 60,
                  justifyContent: 'center',
                  alignItems: 'center',
                  margin: 10,
                  backgroundColor: 'transparent', // No background color
                  borderRadius: 30,
                  borderWidth: 2, // Add a border
                  borderColor: 'gray', // Set border color
                  shadowColor: '#000',
                  shadowOffset: {width: 0, height: 4},
                  shadowOpacity: 0.2,
                  shadowRadius: 5,
                }}
                onPress={() => setValue(prev => prev + num.toString())}>
                <Text style={{fontSize: 24, color: '#000', fontWeight: 'bold'}}>
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScrollView
      scrollEnabled={isLandscape ? true : false}
      contentContainerStyle={[
        styles.scrollViewContainer,
        isLandscape && styles.scrollViewContainerLandscape,
      ]}
      bounces={false}>
      <View style={{flex: 1}}>
        {/* LoginHeader at the top */}
        <LoginHeader />

        {/* Pin-related UI below */}
        <View style={{marginTop: 5}}>
          <Text style={styles.PinCodeTextTitle(fontSize)}>
            {errText}
            {/* {isPinSet ? 'Verify your new passcode' : 'Enter new passcode'} */}
          </Text>
          <Text style={styles.PinCodeTextSubTitle(fontSize)}>
            {suberrText}
            {/* {isPinSet ? 'Verify your new passcode' : 'Enter new passcode'} */}
          </Text>
          <CodeField
            value={value}
            onChangeText={setValue}
            cellCount={codeLength}
            rootStyle={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
            }}
            keyboardType="number-pad"
            editable={false}
            renderCell={({index, symbol, isFocused}) => (
              <Text
                key={index}
                style={{
                  fontSize: 35,
                  textAlign: 'center',
                  color: symbol ? '#000' : 'gray',
                  marginHorizontal: 10,
                  paddingVertical: 5,
                }}>
                {symbol ? '●' : '●'}
              </Text>
            )}
          />

          {renderCustomNumberPad()}

          {/* {isVerified && (
            <Text style={styles.successMessage}>PIN Verified!</Text>
          )} */}

          {/* Delete button at the bottom right */}
        </View>

        <View
          style={{
            paddingHorizontal: 15,
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}>
          <View>
            {showNewPinMessage && (
              <TouchableOpacity onPress={handleSetNewPin}>
                <Text>Input new passcode</Text>
              </TouchableOpacity>
            )}
          </View>
          <View>
            <TouchableOpacity onPress={handleDelete}>
              <Text>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  scrollViewContainer: {
    flexGrow: 1,
    position: 'relative',
  },
  scrollViewContainerLandscape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    fontSize: 24,
    marginBottom: 20,
  },
  codeFieldRoot: {
    marginBottom: 20,
    paddingHorizontal: 30,
  },
  cell: {
    width: 50,
    height: 50,
    borderWidth: 1,
    borderColor: '#000',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusedCell: {
    borderColor: '#007BFF',
  },
  cellText: {
    fontSize: 24,
  },
  numberPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 20,
    width: 240,
  },
  numberButton: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    margin: 5,
    borderRadius: 30,
  },
  numberText: {
    fontSize: 24,
  },
  successMessage: {
    marginTop: 20,
    fontSize: 18,
    color: 'green',
  },
  deleteButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    borderRadius: 30,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  PinCodeTextTitle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.SIZE25, fontSize),
    fontWeight: '500',
  }),
  PinCodeTextSubTitle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: '300',
    marginTop: 5,
  }),
  deleteButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  newPinMessage: {
    position: 'absolute',
    bottom: 20,
    // left: 20,
    backgroundColor: '#4CAF50',
    padding: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  newPinMessageText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default PinLogin;

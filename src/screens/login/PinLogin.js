import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  BackHandler,
} from 'react-native';
import {CodeField} from 'react-native-confirmation-code-field';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {useFontSize} from '../../components/FontSizeContext';
import {FontsValues, increaseFontSize} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {scheduleUploadTransactions} from '../../services/CustomisedBGActions';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';

const PinLogin = ({navigation, routeCallBack}) => {
  const {fontSize} = useFontSize();
  const {handleIsFromPinManager} = UseAppContext()
  const [value, setValue] = useState('');
  const [isPinSet, setIsPinSet] = useState(false); // To check if PIN is already set
  const [storedPin, setStoredPin] = useState(''); // Store the previously entered PIN
  const [showNewPinMessage, setShowNewPinMessage] = useState(false); // To control
  const [errText, seterrTxt] = useState('Enter new passcode');
  // showing the message
  const [isLandscape, setIsLandscape] = useState(
    Dimensions.get('window').width > Dimensions.get('window').height,
  );
  const [storedUser, setStoredUser] = React.useState('');
  const [suberrText, setSubterrTxt] = useState('');

  const codeLength = 4;

  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);

      setStoredUser(user);
    };
    getUserId();
  }, []);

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
            // try {
            // await postPasscode(value);
            await saveUserInLocalStorageAsync(value, Strings.PASSCODE);
            // } catch (error) {
            // }
            routeCallBack(true, undefined)
            handleIsFromPinManager(false)
            // navigation.reset({
            //   index: 0,
            //   routes: [{name: 'Homepage'}],
            // });
            // SubNavigation({
            //   to: 'Homepage',
            //   params: storedUser,
            //   navigation: navigation,
            // });
            scheduleUploadTransactions();
          } else {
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
            }}>
            {row.map(num => (
              <TouchableOpacity
                key={num}
                style={styles.numPadStyle}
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
      scrollEnabled={isLandscape}
      contentContainerStyle={[
        styles.scrollViewContainer,
        isLandscape && styles.scrollViewContainerLandscape,
      ]}
      bounces={false}>
      <View style={{flex: 1,backgroundColor:'white'}}>
        {/* LoginHeader at the top */}
        <LoginHeader />

        {/* Pin-related UI below */}
        <View style={{marginTop: 5}}>
          <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
          <Text style={styles.PinCodeTextSubTitle(fontSize)}>{suberrText}</Text>
          <CodeField
            value={value}
            onChangeText={setValue}
            cellCount={codeLength}
            rootStyle={styles.codeFieldRootStyle}
            keyboardType="number-pad"
            editable={false}
            renderCell={({index, symbol, isFocused}) => (
              <Text
                key={index}
                style={[styles.renderCell, {color: symbol ? '#000' : 'gray'}]}>
                {'●'}
              </Text>
            )}
          />

          {renderCustomNumberPad()}

          {/* Delete button at the bottom right */}
        </View>

        <View style={styles.footerContainer}>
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
  scrollViewContainer: {
    flexGrow: 1,
    position: 'relative',
  },
  scrollViewContainerLandscape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 20,
    width: 240,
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
  numPadStyle: {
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
  },
  codeFieldRootStyle: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  renderCell: {
    fontSize: 35,
    textAlign: 'center',
    marginHorizontal: 10,
    paddingVertical: 5,
  },
  footerContainer: {
    paddingHorizontal: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 100,
  },
});

export default PinLogin;

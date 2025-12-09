import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  BackHandler,
  Platform,
} from 'react-native';
import { CodeField } from 'react-native-confirmation-code-field';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
  setSponsorCountry,
} from '../../services/LocalStorage';
import { useFontSize } from '../../components/FontSizeContext';
import { alignProps, FlexProps, FontsValues, increaseFontSize, JustifyContentProps } from '../../utils/Values';
import Strings from '../../utils/Strings';
import { scheduleUploadTransactions } from '../../services/CustomisedBGActions.android';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HandleModeChange } from '../../utils/OrientationChange';
import { Varaitions, WINDOWWIDTH } from '../../utils/constants';
import { fetchSponsorCountryDetails } from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import Colors from '../../utils/Colors';

const PinLogin = ({ navigation, routeCallBack }) => {
  const { fontSize } = useFontSize();
  const { handleIsFromPinManager } = UseAppContext();
  const [value, setValue] = useState('');
  const [isPinSet, setIsPinSet] = useState(false); // To check if PIN is already set
  const [storedPin, setStoredPin] = useState(''); // Store the previously entered PIN
  const [showNewPinMessage, setShowNewPinMessage] = useState(false); // To control
  const [errText, seterrTxt] = useState('Enter new passcode');
  const [isLandscape, setIsLandscape] = useState(
    Dimensions.get('window').width > Dimensions.get('window').height,
  );
  const [storedUser, setStoredUser] = React.useState('');
  const [suberrText, setSubterrTxt] = useState('');

  const codeLength = 4;


  let orientation = HandleModeChange();

  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      setStoredUser(user);
    };
    getUserId();
    getSponsercontryDetails();
  }, []);
    
const getSponsercontryDetails = async () => {
  try {
    fetchSponsorCountryDetails(
      async ({ country, callingCode }) => {
      await setSponsorCountry(country, callingCode);
      },
      error => {
      }
    );
  } catch (err) {
    console.error('AsyncStorage error:', err);
  }
}

  useEffect(() => {
    const handleOrientationChange = () => {
      setIsLandscape(
        Dimensions.get('window').width > Dimensions.get('window').height,
      );
    };


    const subscription = Dimensions.addEventListener(
      'change',
      handleOrientationChange,
    );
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


  useEffect(() => {
    const handlePinVerification = async () => {
      if (value.length === codeLength) {
        if (!isPinSet) {
          setStoredPin(value);
          setIsPinSet(true);
          seterrTxt('Verify your new passcode');
          setShowNewPinMessage(true);
          setValue('');
        } else {
          if (value === storedPin) {
            await saveUserInLocalStorageAsync(value, Strings.PASSCODE);
            routeCallBack(true, undefined)
            handleIsFromPinManager(false)
            // scheduleUploadTransactions();
          } else {
            seterrTxt('Passcode did not match');
            setSubterrTxt('Please try again.');
            setTimeout(() => {
              seterrTxt('Enter new passcode');
              setSubterrTxt('');
            }, 2000);

            setIsPinSet(false);
            setValue('');
          }
        }
      }
    };

    handlePinVerification();
  }, [value]);


  const handleDelete = () => {
    setValue(prev => prev.slice(0, -1));
  };


  const handleSetNewPin = () => {
    seterrTxt('Enter new passcode');
    setIsPinSet(false);
    setValue('');
    setShowNewPinMessage(false);
  };

  const renderCustomNumberPad = () => {
    const rows = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      [0],
    ];

    return (
      <View style={{ marginTop: 5 }}>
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
                <Text style={{ fontSize: 24, color: '#000', fontWeight: 'bold' }}>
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
    <SafeAreaView style={{ flex: 1, }} edges={["bottom,left,right"]} >
      <ScrollView
        scrollEnabled={isLandscape}
        contentContainerStyle={[
          styles.scrollViewContainer,
          isLandscape && styles.scrollViewContainerLandscape,
        ]}
        bounces={false}>
        <View style={{ flex: 1, backgroundColor: 'white' }}>
          <LoginHeader />

          <View style={{ marginTop: 5 }}>
            <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
            <Text style={styles.PinCodeTextSubTitle(fontSize)}>{suberrText}</Text>
            <CodeField
              value={value}
              onChangeText={setValue}
              cellCount={codeLength}
              rootStyle={styles.codeFieldRootStyle}
              keyboardType="number-pad"
              editable={false}
              renderCell={({ index, symbol, isFocused }) => (
                <Text
                  key={index}
                  style={[styles.renderCell, { color: symbol ? '#000' : 'gray' }]}>
                  {'●'}
                </Text>
              )}
            />

            {renderCustomNumberPad()}

          </View>

          <View style={styles.mainSubView}>
            <View style={styles.footerContainer(orientation)}>
              <View>
                {showNewPinMessage && (
                  <TouchableOpacity onPress={handleSetNewPin}>
                    <Text style={{color:Colors.black}}>Input new passcode</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View>
                <TouchableOpacity onPress={handleDelete}>
                  <Text style={{color:Colors.black}}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scrollViewContainer: {
    flexGrow: 1,
    position: 'relative',
  },
  scrollViewContainerLandscape: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  numberPad: {
    flexDirection: FlexProps.DIRECTIONROW,
    flexWrap: 'wrap',
    marginTop: 20,
    width: 240,
  },
  PinCodeTextTitle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.SIZE25, fontSize),
    fontWeight: '500',
    color:Colors.black
  }),
  PinCodeTextSubTitle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: '300',
    marginTop: 5,
    color:Colors.black
  }),
  numPadStyle: {
    width: 60,
    height: 60,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    margin: 10,
    backgroundColor: 'transparent', // No background color
    borderRadius: 30,
    borderWidth: 2, // Add a border
    borderColor: 'gray', // Set border color
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  codeFieldRootStyle: {
    flexDirection: 'row',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  renderCell: {
    fontSize: 35,
    textAlign: 'center',
    marginHorizontal: 10,
    paddingVertical: 5,
  },
  mainSubView: { justifyContent: JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER },
  footerContainer: orientation => ({
    paddingHorizontal: 15,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginBottom: 100,
    // backgroundColor: 'red',
    width:
      orientation === Varaitions.LANDSCAPE
        ? '80%'
        : (WINDOWWIDTH * 90) / 100,
  }),
});

export default PinLogin;

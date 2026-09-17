import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  BackHandler,
  Pressable,
} from 'react-native';
import { CodeField } from 'react-native-confirmation-code-field';
import LoginHeader from '../../components/organisms/LoginHeader';
import {
  setSponsorCountry,
} from '../../services/LocalStorage';
import { useFontSize } from '../../components/FontSizeContext';
import { alignProps, FlexProps, FontsValues, increaseFontSize, JustifyContentProps } from '../../utils/Values';
import { HandleModeChange } from '../../utils/OrientationChange';
import {  passcodeKeyPad, Varaitions, WINDOWWIDTH } from '../../utils/constants';
import { fetchSponsorCountryDetails } from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import Colors from '../../utils/Colors';
import { hasPassCodePin, setPassCodePin, getPassCodePin } from './pinStore';
import Strings from '../../utils/Strings';
import { useGlobalSessionStore } from '../../store/globalStore';
import PasscodeKeypad from './PasscodeKeypad';


const codeLength = 4;

const PinLogin = () => {
  const { fontSize } = useFontSize();
  const completePinSetup = useGlobalSessionStore((state) => state.completePinSetup)
  const verifyPasscode = useGlobalSessionStore((state) => state.verifyPasscode)

  const [value, setValue] = useState('');
  const [mode, setMode] = useState('loading'); // 'create' | 'confirm' | 'verify'
  const [firstEntry, setFirstEntry] = useState('');
  const [errText, setErrText] = useState('Enter new passcode');
  const [subErrText, setSubErrText] = useState('');
  const [showNewPinMessage, setShowNewPinMessage] = useState(false);

  const orientation = HandleModeChange();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    const initialLoad = async () => {
  
        fetchSponsorCountryDetails(async ({ country, callingCode }) => {
          await setSponsorCountry(country, callingCode);
        }, () => {});

        const exists = await hasPassCodePin();
        if (!mountedRef.current) return;

        if (exists) {
          setMode('verify');
          setErrText('Enter passcode');
        } else {
          setMode('create');
          setErrText('Enter new passcode');
        }
        setSubErrText('');
        setValue('');
    }
    
    initialLoad();

  
   
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);

    return () => {
      mountedRef.current = false;
      backHandler.remove();
    };
  }, []);

  const resetToCreate = () => {
    setMode('create');
    setFirstEntry('');
    setValue('');
    setErrText('Enter new passcode');
    setSubErrText('');
    setShowNewPinMessage(false);
  };

  const resetToVerify = () => {
    setMode('verify');
    setFirstEntry('');
    setValue('');
    setErrText('Enter passcode');
    setSubErrText('');
    setShowNewPinMessage(false);
  };

  const submitIfComplete = async (nextValue) => {
    try {
      if (mode === 'create') {
        setFirstEntry(nextValue);
        setValue('');
        setMode('confirm');
        setErrText('Verify your new passcode');
        setSubErrText('');
        setShowNewPinMessage(true);
        return;
      }

      if (mode === 'confirm') {
        if (nextValue === firstEntry) {
          completePinSetup()
          setPassCodePin(nextValue);
        } else {
          setErrText('Passcode did not match');
          setSubErrText('Please try again.');
          setTimeout(() => {
            if (!mountedRef.current) return;
            resetToCreate();
          }, 900);
        }
        return;
      }

      if (mode === 'verify') {
        const storedPin = await getPassCodePin();
        const ok = storedPin && nextValue === storedPin;
        if (ok) {
          verifyPasscode()
        } else {
          setErrText('Incorrect passcode');
          setSubErrText('Try again.');
          setTimeout(() => {
            if (!mountedRef.current) return;
            resetToVerify();
          }, 700);
        }
        return;
      }
    } catch {
      resetToVerify();
    }
  };

  const onDigitPress = (num) => {
  let completedPin = '';

  setValue(prev => {
    if (prev.length >= codeLength) return prev;

    const newValue = prev + String(num);

    if (newValue.length === codeLength) {
      completedPin = newValue;
    }

    return newValue;
  });

  if (completedPin) {
    requestAnimationFrame(() => {
      submitIfComplete(completedPin);
    });
  }
};

  const handleDelete = () => {
    setValue(prev => (prev.length ? prev.slice(0, -1) : prev));
  };

  const handleSetNewPin = () => resetToCreate();

  return (
    <View style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView
        scrollEnabled={Strings.LANDSCAPE === orientation}
        contentContainerStyle={[
          styles.scrollViewContainer,
          Strings.LANDSCAPE === orientation && styles.scrollViewContainerLandscape,
        ]}
        bounces={false}
      >
        <View style={styles.scrollViewInnerContainer}>
          <LoginHeader />

          <View style={styles.passCodeContainer}>
            <Text style={styles.PinCodeTextTitle(fontSize)}>{errText}</Text>
            <Text style={styles.PinCodeTextSubTitle(fontSize)}>{subErrText}</Text>
            <CodeField
              value={value}
              onChangeText={setValue}
              cellCount={codeLength}
              rootStyle={styles.codeFieldRootStyle}
              keyboardType="number-pad"
              editable={false}
              renderCell={({ index, symbol }) => (
                <Text key={index} style={[styles.renderCell, { color: symbol ? '#000' : 'gray' }]}>
                  {'●'}
                </Text>
              )}
              returnKeyType="done"
            />
            </View>
          <PasscodeKeypad onDigitPress={onDigitPress}/>

          <View style={styles.mainSubView}>
            <View style={styles.footerContainer(orientation)}>
              <View>
                {showNewPinMessage && (
                  <Pressable onPress={handleSetNewPin}>
                    <Text style={{ color: Colors.black }}>Input new passcode</Text>
                  </Pressable>
                )}
              </View>
              <View>
                <Pressable onPress={handleDelete}>
                  <Text style={{ color: Colors.black }}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default PinLogin;




const styles = StyleSheet.create({
  container:{
     flex: 1 
  },
  scrollViewContainer: {
    flexGrow: 1,
    position: 'relative',
  },
  scrollViewContainerLandscape: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  scrollViewInnerContainer:{
     flex: 1, backgroundColor: 'white' 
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
  passCodeContainer:{
     marginTop: 5 
  },
});
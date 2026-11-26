import React, { useState, useEffect, useRef, useContext } from 'react';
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
import {theme} from '../../theme';
import { BodyColorContext } from '../../theme/SurfaceTint';
import { alignProps, FlexProps, JustifyContentProps } from '../../utils/Values';
import { HandleModeChange } from '../../utils/OrientationChange';
import {  passcodeKeyPad, Varaitions, WINDOWWIDTH } from '../../utils/constants';
import { fetchSponsorCountryDetails } from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import Colors from '../../utils/Colors';
import { hasPassCodePin, setPassCodePin, getPassCodePin } from './pinStore';
import Strings from '../../utils/Strings';
import { useGlobalSessionStore } from '../../store/globalStore';
import PasscodeKeypad from './PasscodeKeypad';
import { passcode_test_ids } from '../../utils/AutomationTestId';

const codeLength = 4;

const PinLogin = () => {
  const { fontSize } = useFontSize();
  // The tenant body colour while it is not white, else null (default theme looks as before).
  const tenantBody = useContext(BodyColorContext);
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
      {/* Scrolls in portrait too: at a large device font size the keypad
          is taller than the screen. */}
      <ScrollView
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
                // A progress dot drawn with a glyph, not text to read.
                // On a tenant body colour both inks are repainted to the same contrast
                // colour, so an empty dot is dimmed to tell it from an entered one.
                <Text
                  key={index}
                  allowFontScaling={false}
                  style={[
                    styles.renderCell,
                    { color: symbol ? '#000' : 'gray' },
                    !symbol && tenantBody && styles.renderCellEmptyTinted,
                  ]}
                >
                  {'●'}
                </Text>
              )}
              returnKeyType="done"
            />
            </View>
          <PasscodeKeypad onDigitPress={onDigitPress}/>

          <View style={styles.mainSubView}>
            <View style={styles.footerContainer(orientation)}>
              <View style={styles.actionStart}>
                {showNewPinMessage && (
                  <Pressable
                    testID={passcode_test_ids.pin_login_new_passcode}
                    accessible={true}
                    accessibilityLabel={passcode_test_ids.pin_login_new_passcode}
                    onPress={handleSetNewPin}
                    style={styles.actionTouch}>
                    <Text style={{ color: Colors.black }}>Input new passcode</Text>
                  </Pressable>
                )}
              </View>
              <View style={styles.actionEnd}>
                <Pressable
                  testID={passcode_test_ids.pin_login_delete}
                  accessible={true}
                  accessibilityLabel={passcode_test_ids.pin_login_delete}
                  onPress={handleDelete}
                  style={styles.actionTouch}>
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
  // No fill of its own: the screen sits on the tenant body colour (Navigation's
  // theme background), as EnterPassCode does.
  scrollViewInnerContainer:{
     flex: 1,
     // backgroundColor: 'white'
  },
  numberPad: {
    flexDirection: FlexProps.DIRECTIONROW,
    flexWrap: 'wrap',
    marginTop: 20,
    width: 240,
  },
  PinCodeTextTitle: fontSize => ({
    textAlign: 'center',
    fontSize: theme.fontSize.px25,
    fontWeight: '500',
    color:Colors.black
  }),
  PinCodeTextSubTitle: fontSize => ({
    textAlign: 'center',
    fontSize: theme.fontSize.lg,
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
    fontSize: theme.fontSize.px35,
    textAlign: 'center',
    marginHorizontal: 10,
    paddingVertical: 5,
  },
  renderCellEmptyTinted: {
    opacity: 0.35,
  },
  mainSubView: { justifyContent: JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER },
  // The left action wraps onto a second line rather than run into "Delete".
  actionStart: {
    flexShrink: 1,
  },
  actionEnd: {
    flexShrink: 0,
  },
  actionTouch: {
    paddingVertical: 8,
  },
  footerContainer: orientation => ({
    paddingHorizontal: 15,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: 'center',
    // Keeps "Input new passcode" and "Delete" apart at a large text size.
    columnGap: 24,
    // Was 100: the blank space under the actions pushed the page past the
    // screen, so PIN Login scrolled. Matches EnterPassCode's footer.
    // marginBottom: 100,
    marginBottom: 16,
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
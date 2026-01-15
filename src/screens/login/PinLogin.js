import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  BackHandler,
  Pressable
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
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { HandleModeChange } from '../../utils/OrientationChange';
import { Varaitions, WINDOWWIDTH } from '../../utils/constants';
import { fetchSponsorCountryDetails } from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import Colors from '../../utils/Colors';
import { hasPassCodePin, setPassCodePin, getPassCodePin } from './pinStore';


const codeLength = 4;

const PinLogin = ({ navigation, routeCallBack }) => {
  const { fontSize } = useFontSize();
  const { handleIsFromPinManager } = UseAppContext();

  const [value, setValue] = useState('');
  const [mode, setMode] = useState('loading'); // 'create' | 'confirm' | 'verify'
  const [firstEntry, setFirstEntry] = useState('');
  const [errText, setErrText] = useState('Enter new passcode');
  const [subErrText, setSubErrText] = useState('');
  const [showNewPinMessage, setShowNewPinMessage] = useState(false);
  const [isLandscape, setIsLandscape] = useState(
    Dimensions.get('window').width > Dimensions.get('window').height
  );

  const orientation = HandleModeChange();
  const runningRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    (async () => {
      try {
        fetchSponsorCountryDetails(async ({ country, callingCode }) => {
          await setSponsorCountry(country, callingCode);
        }, () => {});

        const exists = await hasPassCodePin();
        if (!mountedRef.current) return;

        if (exists) {
          setMode('verify');
          setErrText('Enter passcode');
          setShowNewPinMessage(false);
        } else {
          setMode('create');
          setErrText('Enter new passcode');
          setShowNewPinMessage(false);
        }
        setSubErrText('');
        setValue('');
      } catch {
        setMode('verify');
        setErrText('Enter passcode');
        setSubErrText('');
        setValue('');
      }
    })();

    const onDim = () => {
      setIsLandscape(Dimensions.get('window').width > Dimensions.get('window').height);
    };
    const dimSub = Dimensions.addEventListener('change', onDim);
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);

    return () => {
      mountedRef.current = false;
      dimSub?.remove();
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
    if (nextValue.length !== codeLength || runningRef.current || mode === 'loading') return;
    runningRef.current = true;
    try {
      if (mode === 'create') {
        setFirstEntry(nextValue);
        setValue('');
        setMode('confirm');
        setErrText('Verify your new passcode');
        setSubErrText('');
        setShowNewPinMessage(true);
        runningRef.current = false;
        return;
      }

      if (mode === 'confirm') {
        if (nextValue === firstEntry) {
          await setPassCodePin(nextValue);
          routeCallBack?.(true, undefined);
          handleIsFromPinManager?.(false);
        } else {
          setErrText('Passcode did not match');
          setSubErrText('Please try again.');
          setTimeout(() => {
            if (!mountedRef.current) return;
            resetToCreate();
          }, 900);
        }
        runningRef.current = false;
        return;
      }

      if (mode === 'verify') {
        const storedPin = await getPassCodePin();
        const ok = storedPin && nextValue === storedPin;
        if (ok) {
          routeCallBack?.(true, undefined);
          handleIsFromPinManager?.(false);
        } else {
          setErrText('Incorrect passcode');
          setSubErrText('Try again.');
          setTimeout(() => {
            if (!mountedRef.current) return;
            resetToVerify();
          }, 700);
        }
        runningRef.current = false;
        return;
      }
    } catch {
      runningRef.current = false;
      resetToVerify();
    }
  };

  const onDigitPress = (num) => {
    setValue(prev => {
      if (prev.length >= codeLength) return prev;
      return prev + String(num);
    });
  };

  useEffect(() => {
    if (value.length === codeLength) {
      submitIfComplete(value);
    }
  }, [value, mode]);


  const handleDelete = () => {
    setValue(prev => (prev.length ? prev.slice(0, -1) : prev));
  };

  const handleSetNewPin = () => resetToCreate();

  const renderCustomNumberPad = () => {
    const rows = [[1,2,3],[4,5,6],[7,8,9],[0]];
    return (
      <View style={{ marginTop: 5 }}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: 'row', justifyContent: 'center' }}>
            {row.map(num => (
              <Pressable key={num} style={styles.numPadStyle} onPress={() => onDigitPress(num)}>
                <Text style={{ fontSize: 24, color: '#000', fontWeight: 'bold' }}>{num}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={{ flex: 1 }} edges={['bottom','left','right']}>
      <ScrollView
        scrollEnabled={isLandscape}
        contentContainerStyle={[
          styles.scrollViewContainer,
          isLandscape && styles.scrollViewContainerLandscape,
        ]}
        bounces={false}
      >
        <View style={{ flex: 1, backgroundColor: 'white' }}>
          <LoginHeader />

          <View style={{ marginTop: 5 }}>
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

            {renderCustomNumberPad()}
          </View>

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
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, StatusBar, BackHandler, Dimensions, Text, TouchableOpacity, ScrollView } from 'react-native';
import LoginHeader from '../../components/organisms/LoginHeader'
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import PINCode, { hasUserSetPinCode, resetPinCodeInternalStates } from '@haskkor/react-native-pincode';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { SubNavigation } from '../../navigation/SubNavigation';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { useIsFocused } from '@react-navigation/native';
import { FontStyle, FontsFamily, JustifyContentProps, alignProps } from '../../utils/Values';
import { WINDOWHEIGHT } from '../../utils/constants';


const PinLogin = ({ navigation }) => {
    const [PINCodeStatus, setPINCodeStatus] = useState('choose');
    const { handleSetPassword } = UseAppContext()
    const [storedUser, setStoredUser] = React.useState('');
    const [storedPswd, setStoredPswd] = React.useState('');
    const [storedCompanyId, setStoredCompanyId] = React.useState('');
    const [pswLength, setPswLength] = useState(false);
    const [rerenderFlag, setRerenderFlag] = useState(false);
    const isFocused = useIsFocused();
    const [count, setCount] = useState(0);
    const [isLandscape, setIsLandscape] = useState(null);

    useEffect(() => {
        const getUserId = async () => {
            const user = await getUserFromStorageAsync(Strings.EMPID);
            const pswd = await getUserFromStorageAsync(Strings.PSWD);
            const company_Id = await getUserFromStorageAsync(Strings.COMPANY_ID);
            setStoredPswd(pswd);
            setStoredCompanyId(company_Id);
            setStoredUser(user);
        }
        getUserId();

    }, []);

  

    useEffect(() => {
        const backAction = () => {
            return true;
        };

        const backHandler = BackHandler.addEventListener(
            'hardwareBackPress',
            backAction
        );
        return () => backHandler.remove();
    }, []);

    useEffect(() => {
      const handleOrientationChange = () => {
          setIsLandscape(Dimensions.get('window').width > Dimensions.get('window').height);
      };

      Dimensions.addEventListener('change', handleOrientationChange);
  }, [isLandscape]);


    const finishProcess = async () => {
        const hasPinApp = await hasUserSetPinCode();
        if (hasPinApp) {
            SubNavigation({
                to: 'Homepage',
                params: storedUser,
                navigation: navigation,
            });
            handleSetPassword();
        }
    };

    const handleNewPasscode = () => {
        resetPinCodeInternalStates()
        setPINCodeStatus('choose')
        setRerenderFlag(!rerenderFlag);
        setPswLength(false);
        setCount(0);
    }

    const handlePinLength = (e) => {
        if (e === 4 && count === 0) {
            setPswLength(true);
            setCount(count + 1);
        } else if (e === 4 && count === 1) {
            setPswLength(false);
            setCount(0);
        }
    };

    return (
      <ScrollView scrollEnabled={isLandscape?true:false} contentContainerStyle={[styles.scrollViewContainer, isLandscape && styles.scrollViewContainerLandscape]} bounces={false}>
            <View style={styles.container} key={isFocused ? 'focused' : 'unfocused'}>
                <StatusBar
                    translucent={true}
                    backgroundColor={Colors.blue7}
                    barStyle={Strings.DARKCONTENT}
                />
                <LoginHeader/>
                <PINCode
                    status={PINCodeStatus}
                    touchIDDisabled={true}
                    finishProcess={finishProcess}
                    stylePinCodeButtonCircle={styles.CodeButtonCircle}
                    styleMainContainer={isLandscape?styles.MainContainerLandScape:styles.MainContainer}
                    stylePinCodeCircle={styles.PinCodeCircle}
                    stylePinCodeTextButtonCircle={styles.PinCodeTextButtonCircle}
                    stylePinCodeTextSubtitle={styles.PinCodeTextSubtitle}
                    stylePinCodeTextTitle={styles.PinCodeTextTitle}
                    buttonDeleteText={Strings.DELETE}
                    iconButtonDeleteDisabled={true}
                    stylePinCodeColumnDeleteButton={[styles.PinCodeColumnDeleteButton, isLandscape && styles.PinCodeColumnDeleteButtonLandscape]}
                    stylePinCodeDeleteButtonText={styles.PinCodeDeleteButtonText}
                    titleChoose={Strings.TITLE_CHOOSE}
                    titleConfirm={Strings.TITLE_CONFIRM}
                    titleConfirmFailed={Strings.TITLE_CONFIRM_FAILED}
                    numbersButtonOverlayColor={Strings.WHITE}
                    stylePinCodeDeleteButtonColorHideUnderlay={Strings.BLACK}
                    stylePinCodeDeleteButtonColorShowUnderlay={Strings.BLACK}
                    stylePinCodeButtonNumber={Strings.BLACK}
                    stylePinCodeColorTitle={Strings.BLACK}
                    subtitleChoose=" "
                    stylePinCodeColumnButtons={isLandscape?styles.PinCodeColumnButtonsLandScape:styles.PinCodeColumnButtons}
                    stylePinCodeColorSubtitleError={Strings.BLACK}
                    stylePinCodeColorTitleError={Strings.BLACK}
                    getCurrentPinLength={(e) => { handlePinLength(e) }}
                    key={rerenderFlag ? 'rerender1' : 'rerender2'}
                />

                <TouchableOpacity
                    style={isLandscape ?styles.LeftComponentMainViewLandscape:styles.LeftComponentMainView}
                    onPress={() => { handleNewPasscode() }}
                >
                    {pswLength ? <Text style={styles.LeftComponentText}>{Strings.NEW_PASSCODE}</Text> : null}
                </TouchableOpacity>

                <View style={isLandscape?styles.ServiceLandScape:styles.Service}>
                    <Text style={styles.COPYRIGHT_TEXT}>{Strings.COPYRIGHT}</Text>
                </View>

            </View>
        </ScrollView>
    );
};

const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;
const styles = StyleSheet.create({
 
    scrollViewContainer: {
      flexGrow: 1,
      position:'relative'
  },
  scrollViewContainerLandscape: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
  },

    container: {
        flex: 1,
        backgroundColor: Colors.INWHITE,
    },
    title: {
        fontSize: 20,
        textAlign: alignProps.ITEMSCENTER,
        margin: 10,
        marginTop: 20,
    },
    button: {
        marginBottom: 10,
        padding: 10,
    },
    bold: {
        fontWeight: 'bold',
    },
    seperator: {
        margin: 10,
        marginVertical: 8,
        borderBottomColor: '#737373',
        borderBottomWidth: StyleSheet.hairlineWidth,
    },

    CodeButtonCircle: {
        borderColor: 'black',
        borderWidth: 1,
        backgroundColor: Colors.INWHITE,
        color: '#fff'
    },

    MainContainer: {
        backgroundColor: Colors.INWHITE,
        marginBottom:'15%'
    },

    MainContainerLandScape: {
      backgroundColor: Colors.INWHITE,
      marginTop:'3%'
  },


    PinCodeCircle: {
        backgroundColor: Colors.INBLACK,
        height: 20,
        width: 20,
        borderRadius: 40,
        marginLeft: 5,
        marginBottom:'15%'
    },

    PinCodeTextButtonCircle: {
        fontSize: 30,
        fontWeight: '300',
      
    },

    PinCodeTextSubtitle: {
        fontSize: 18,
        fontWeight: '300'
    },

    PinCodeTextTitle: {
        fontSize: 25,
        fontWeight: '500'
    },

    PinCodeColumnDeleteButton: {
        top:55, 
        color: Strings.BLACK,
    },

    PinCodeColumnDeleteButtonLandscape: {
      top: 28, 
  },

    PinCodeDeleteButtonText: {
        fontSize: 16,
        fontWeight: '900'
    },

    PinCodeColumnButtons: {
      top: '-6%',
    },

    PinCodeColumnButtonsLandScape: {
      top: -8,
  },

    LeftComponentMainView: {
        // bottom:windowHeight*0.1,
        // left:windowHeight*0.03,
        // position:'absolute'  
               bottom:WINDOWHEIGHT*0.12,
               left:WINDOWHEIGHT*0.02,
               position:'absolute',
               zIndex:100
    },

    LeftComponentMainViewLandscape: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    position: 'absolute',
    bottom:30,
    left:180
  },

    LeftComponentText: {
        fontSize: 16,
        fontWeight: '400',
        color: 'black',
    },

    Service: {
        display: 'flex',
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignSelf: alignProps.ITEMSCENTER,
        position: 'absolute',
        bottom: 20
    },

    ServiceLandScape: {
      display: 'flex',
      justifyContent: JustifyContentProps.CONTENTCENTER,
      alignSelf: alignProps.ITEMSCENTER,
      position: 'absolute',
      bottom: '1%',
  },
    

    COPYRIGHT_TEXT: {
        textAlign: alignProps.ITEMSCENTER,
        alignItems: alignProps.ITEMSCENTER,
        fontFamily: FontsFamily.SOFIAPROREGULAR,
        fontStyle: FontStyle.NORMAL,
        color: Colors.grey12,
    },

});

export default PinLogin;
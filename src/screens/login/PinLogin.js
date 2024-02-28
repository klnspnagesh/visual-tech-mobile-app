import React, { useState ,useEffect} from 'react';
import { View, StyleSheet, StatusBar,BackHandler,Dimensions,Text, TouchableOpacity} from 'react-native';
import LoginHeader from '../../components/organisms/LoginHeader'
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import LoginStyles from '../login/LoginStyles';
import CustomText from '../../components/atoms/CustomText';
import PINCode, { hasUserSetPinCode ,resetPinCodeInternalStates} from '@haskkor/react-native-pincode';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { SubNavigation } from '../../navigation/SubNavigation';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { useIsFocused } from '@react-navigation/native';


const PinLogin = ({ navigation }) => {
    const [PINCodeStatus, setPINCodeStatus] = useState('choose');
    const { handleSetPassword } = UseAppContext()
    const [storedUser, setStoredUser] = React.useState('');
    const [storedPswd, setStoredPswd] = React.useState('');
    const [storedCompanyId, setStoredCompanyId] = React.useState('');
    const [pswLength,setPswLength] = useState(false)
    const [rerenderFlag, setRerenderFlag] = useState(false);
    const isFocused = useIsFocused();
    const [count, setCount] = useState(0);

    useEffect(() => {
        const getUserId = async () => {
          const user = await getUserFromStorageAsync(Strings.EMPID);
          const pswd = await getUserFromStorageAsync('pswd');
          const company_Id = await getUserFromStorageAsync('companyId');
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


    const finishProcess = async (pin) => {
        const hasPinApp = await hasUserSetPinCode();
       if (hasPinApp){
            SubNavigation({
                to: 'Homepage',
                params: storedUser,
                navigation: navigation,
              });
            handleSetPassword();
            }
    };

    const handleNewPasscode = () =>{
      resetPinCodeInternalStates()
      setPINCodeStatus('choose')
      setRerenderFlag(!rerenderFlag);
      setPswLength(false);
      setCount(0); 
    }




   

    // const handlePinLength = (e) =>{
    //   console.log(e,"hieeeeeeeeeeee")
    //    if(e > 0){
    //     setPswLength(true)
    //   }else if(e === 0 || e === undefined){
    //     setPswLength(false)
    //   }
    // } 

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
                styleMainContainer={styles.MainContainer}
                stylePinCodeCircle={styles.PinCodeCircle}
                stylePinCodeTextButtonCircle={styles.PinCodeTextButtonCircle}
                stylePinCodeTextSubtitle={styles.PinCodeTextSubtitle}
                stylePinCodeTextTitle={styles.PinCodeTextTitle}
                 buttonDeleteText={Strings.DELETE}
                iconButtonDeleteDisabled={true}
                stylePinCodeColumnDeleteButton={styles.PinCodeColumnDeleteButton}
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
                stylePinCodeColumnButtons={styles.PinCodeColumnButtons}
                stylePinCodeColorSubtitleError={Strings.BLACK}
                stylePinCodeColorTitleError={Strings.BLACK}
                getCurrentPinLength={(e)=>{handlePinLength(e)}}
                key={rerenderFlag ? 'rerender1' : 'rerender2'}
            />

<TouchableOpacity 
style={styles.LeftComponentMainView}
onPress={()=>{handleNewPasscode()}}
>
{pswLength ?<Text style={styles.LeftComponentText}>Input new passcode</Text>:null}
      </TouchableOpacity>

<View >
                <CustomText
                  txtStyle={LoginStyles.copyright}
                  text={Strings.COPYRIGHT}
                />
              </View>

        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'white',
    },
    title: {
        fontSize: 20,
        textAlign: 'center',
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

    CodeButtonCircle:{
       borderColor: 'black', 
      borderWidth: 1, 
      backgroundColor: 'white' ,
      color:'#fff'
    },

    MainContainer:{
       backgroundColor: 'white',
       top:-10 
    },

    PinCodeCircle:{
      backgroundColor: 'black',
       height: 20, 
       width: 20, 
       borderRadius: 40 ,
       top:-30,
       marginLeft:5,
    },
  
    PinCodeTextButtonCircle:{
      fontSize: 30, 
      fontWeight: '300'
    },

    PinCodeTextSubtitle:{
      fontSize: 18, 
      fontWeight: '300' 
    },

    PinCodeTextTitle:{
      fontSize: 25, 
      fontWeight: '500'
    },

    PinCodeColumnDeleteButton:{
      top:55 ,
      color:'black'
    },

    PinCodeDeleteButtonText:{
      color: 'red', 
      fontSize: 16, 
      fontWeight: '900'
    },

    PinCodeColumnButtons:{
      top:-55
    },

    LeftComponentMainView: {
      display:'flex',
       justifyContent:'center',
       alignItems:'center',
       position:'absolute',
      bottom:Dimensions.get('screen').width / 5.5,
      left:Dimensions.get('screen').width / 25,
    },

    LeftComponentText: {
      fontSize: 16,
      fontWeight: '400',
      color: 'black',
    },

});

export default PinLogin;

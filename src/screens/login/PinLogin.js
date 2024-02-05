import React, { useState ,useEffect} from "react";
import { View, Text, StyleSheet, StatusBar,BackHandler} from "react-native";
import LoginHeader from '../../components/organisms/LoginHeader'
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import LoginStyles from '../login/LoginStyles';
import CustomText from '../../components/atoms/CustomText';
import PINCode, { hasUserSetPinCode } from '@haskkor/react-native-pincode';
import { UseAppContext } from "../AppContextLogin/LoginAppContext";
import { SubNavigation } from '../../navigation/SubNavigation';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { useIsFocused } from '@react-navigation/native';

const PinLogin = ({ navigation }) => {
    const [PINCodeStatus, setPINCodeStatus] = useState("choose");
    const { handleSetPassword } = UseAppContext()
    const [storedUser, setStoredUser] = React.useState('');
    const [storedPswd, setStoredPswd] = React.useState('');
    const [storedCompanyId, setStoredCompanyId] = React.useState('');
    const isFocused = useIsFocused();

    useEffect(() => {
        const getUserId = async () => {
          const user = await getUserFromStorageAsync(Strings.EMPID);
          const pswd = await getUserFromStorageAsync('pswd');
          const company_Id = await getUserFromStorageAsync('companyId');
          setStoredPswd(pswd);
          setStoredCompanyId(company_Id);
          setStoredUser(user)
        }
        getUserId()
      
      }, [])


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

    
    const finishProcess = async () => {
        const hasPin = await hasUserSetPinCode();
       if(hasPin){
            SubNavigation({
                to: 'Homepage',
                params: storedUser,
                navigation: navigation,
              });
            handleSetPassword()
            }
    };





    // const LeftComponent = () => {
    //     return (
    //         <View style={{ justifyContent: 'center', alignItems: 'center', display: 'flex',top:-16 }}>
    //             <Text style={{ fontSize: 16, fontWeight: '900' ,color:'black' }}>Log Out</Text>
    //         </View>
    //     );
    // };



    const handlePin = (e) =>{  
        console.log(e,'<<<<<<<<<<<<>>>>>>>>>>>')
    }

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
                endProcessFunction={(e)=>{handlePin(e)}}
                stylePinCodeButtonCircle={{ borderColor: 'black', borderWidth: 1, backgroundColor: 'white' ,color:'#fff !important'}}
                styleMainContainer={{ backgroundColor: 'white' }}
                stylePinCodeCircle={{ backgroundColor: 'black', height: 20, width: 20, borderRadius: 40 ,top:-35}}
                stylePinCodeTextButtonCircle={{ fontSize: 30, fontWeight: '900' }}
                stylePinCodeTextSubtitle={{ fontSize: 18, fontWeight: '300' }}
                stylePinCodeTextTitle={{ fontSize: 25, fontWeight: '500', marginBottom: 0 }}
                // bottomLeftComponent={LeftComponent}
                buttonDeleteText='Delete'
                iconButtonDeleteDisabled={true}
                stylePinCodeColumnDeleteButton={{ top:40 ,color:'black'}}
                stylePinCodeDeleteButtonText={{ color: 'red', fontSize: 16, fontWeight: '900' }}
                titleChoose='Enter new passcode'
                titleConfirm='Verify your new passcode'
                numbersButtonOverlayColor='white'
                stylePinCodeDeleteButtonColorHideUnderlay='black'
                stylePinCodeDeleteButtonColorShowUnderlay='black'
                stylePinCodeButtonNumber='black'
                stylePinCodeColorTitle='black'
                stylePinCodeHiddenPasswordCircle='red'
                subtitleChoose=' '
                stylePinCodeColumnButtons={{top:-60}}   
                stylePinCodeColorSubtitleError='black'
                stylePinCodeColorTitleError='black'       
            />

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
        backgroundColor: "#F5FCFF",
    },
    title: {
        fontSize: 20,
        textAlign: "center",
        margin: 10,
        marginTop: 20,
    },
    button: {
        marginBottom: 10,
        padding: 10,
    },
    bold: {
        fontWeight: "bold",
    },
    seperator: {
        margin: 10,
        marginVertical: 8,
        borderBottomColor: "#737373",
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
});

export default PinLogin;
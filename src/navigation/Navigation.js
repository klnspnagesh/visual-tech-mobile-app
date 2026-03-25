import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Login from '../screens/login/Login';
import BottomtabsNavigation from './BottomtabsNavigation';
import ForgetPassword from '../screens/login/ForgetPassword';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import Equipment from '../screens/equipment/Equipment';
import Notes from '../screens/notes/Notes';
import AddEditNote from '../screens/notes/AddEditNote';
import {
  LOGIN,
  FORGET_PASSWORD,
  BOTTOM_TAB_NAVIGATION,
  DYNAMIC_HEADER,
  WORKFLOW,
  EQUIPMENT,
  LIBRARY,
  NOTES,
  SUPPORT_CHATS,
  ADDEDITNOTE,
  TOP_TABS_NAVIGATION,
  ADDTECHNICIAN,
  VIDEOROOM,
  ADDEMAIL,
  CHATSCREEN,
  TAGSEARCH,
  INFO_CUSTOMER,
  LIBRARY_CUSTOMER,
  SETTINGS_CUSTOMER,
  TOP_CUST_TABS_NAVIGATION,
  PDFVIEW,
  DBTRANSACTION,
  CREATEEQUIPMENT,
  ADD_WORKFLOW_PAGE,
  ADDEQUIPMENT,
  CUSTOMERCONTACTS,
  RESET_PASSWORD,
  ENTERPASSCODE,
  PDFCOMVIEW,
  DYNAMICTABLEINFO,
  REPORTABUG,
  PARTSDETAILS,
  LABORDETAILS,
  PARTSSCREEN,
  LABORSCREEN,
  LABORTIMESHEET,
} from '../utils/constants';
import TopTabsNavigation from '../navigation/TopTabsNavigation';
import TopCustTabsNavigation from './TopCustTabsNavigation';
import DynamicHeader from '../components/molecules/DynamicHeader';
import AddTechnician from '../screens/communication/Chats/AddTechnician';
import AddEmail from '../screens/communication/Emails/AddEmail';
import ChatScreen from '../screens/communication/Chats/ChatScreen/ChatScreen';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../services/LocalStorage';
import Colors from '../utils/Colors';
import TagSearch from '../screens/workorder/search/TagSearch';
import CustInfo from '../screens/customer/info/CustInfo';
import CustLibrary from '../screens/customer/library/CustLibrary';
import CustSettings from '../screens/customer/settings/CustSettings';
import SupportChats from '../screens/workorderdetails/modals/SupportChats';
import MyPDFViewer from '../components/Pdfview';
import DbTransaction from '../sqlDatabase/LocalDbComponents/DbTransaction';
import EquipmentInfo from '../screens/equipment/info/EquipmentInfo';
import EquipmentLibrary from '../screens/equipment/library/EquipmentLibrary';
import EquipmentNotes from '../screens/equipment/notes/EquipmentNotes';
import EquipmentWorkFlows from '../screens/equipment/workflows/EquipmentWorkFlows';
import TopEquipTabsNavigation from './TopEquipTabsNavigation';
import Videoroom from '../screens/communication/Calls/Videoroom';
import Strings from '../utils/Strings';
import CustEquipments from '../screens/customer/equipments/CustEquipments';
import CreateEquipment from '../screens/equipment/CreateEquipment';
import PinLogin from '../screens/login/PinLogin';
import {UseAppContext} from '../screens/AppContextLogin/LoginAppContext';
import AddEquipment from '../screens/equipment/components/AddEquipment';
import CreateWorkOrderScreen from '../screens/workorder/workorder/createWo/CreateWorkOrderScreen';
import CreateWorkOrderUi from '../screens/workorder/workorder/createWo/CreateWorkOrderUi';
import AllCustomers from '../screens/customer/settings/AllCustomers';
import AllTechnicians from '../screens/technicians/AllTechnicians';
import CustomerContact from '../screens/customer/CustomerContact';
import AddWorkFlowPage from '../screens/workflow/AddWorkFlowPage';
import CurrentMembers from '../screens/workorder/workorder/createWo/CurrentMembers';
import CustomerContacts from '../screens/workorder/workorder/createWo/CustomerContacts';
import CustomerEditScreen from '../screens/customer/editCustomer.js/CustomerEditScreen';
import ResetPassword from '../screens/login/ResetPassword';
import EnterPassCode from '../screens/login/EnterPassCode';
import PdfComView from '../services/PdfComView';
import DynamicTableInfo from '../sqlDatabase/LocalDbComponents/DynamicTableInfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReportBug from '../utils/ReportBug';
import PartsDetails from '../screens/Parts/PartsDetails';
import LaborDetails from '../screens/Labors/LaborDetails';
import PartsScreen from '../screens/Parts/PartsScreen';
import LaborScreen from '../screens/Labors/LaborScreen';
import { getPassCodePin } from '../screens/login/pinStore';
import LaborTimeSheet from '../screens/Labors/LaborTimeSheet';
import FullScreenWithZoom from '../screens/workorder/modals/wolistimagemodal/FullScreenWithZoom';
import  { WoListImageScreen } from '../screens/workorder/modals/wolistimagemodal/WoListImageScreen';
import { useLoginDetailsStore } from '../store/globalStore';

const Stack = createNativeStackNavigator();

const AuthStack = ({route, routeCallBack}) => {
  const state = UseAppContext();
  const {hasPin, usePasswordLogin} = state;
  const [isCheckingPassCode, setIsCheckingPassCode] = React.useState(true); 

  const [storedPassCode, setstoredPassCode] = React.useState('');
 

  React.useEffect(() => {
    PassCodeChecking();
  }, []);

  const PassCodeChecking = async () => {
    if((await AsyncStorage.getAllKeys()).length > 1) {
      const storeddPassCode = await getPassCodePin();
      setstoredPassCode(storeddPassCode);
    }
    setIsCheckingPassCode(false); 
  };

  if (isCheckingPassCode) return null; 

  return (
    <Stack.Navigator>
      {storedPassCode?.length > 0 ? (
        <Stack.Screen
          name={ENTERPASSCODE}
          initialParams={{route: route?.params}}
          options={{headerShown: false}}>
          {props => <EnterPassCode {...props} routeCallBack={routeCallBack} />}
        </Stack.Screen>
      ) : (
        <Stack.Screen
          name={LOGIN}
          component={Login}
          options={{
            headerShown: false,
          }}
        />
      )}

<Stack.Screen
        name={FORGET_PASSWORD}
        initialParams={{route: route?.params}}
        options={{
          headerShown: false,
        }}
      >{props => <ForgetPassword {...props} routeCallBack={routeCallBack} />}</Stack.Screen>
      <Stack.Screen
        name={RESET_PASSWORD}
        initialParams={{route: route?.params}}
        options={{
          headerShown: false,
        }}
      >{props => <ResetPassword {...props} routeCallBack={routeCallBack} />}</Stack.Screen>
      
        <Stack.Screen name={'PinLogin'}  options={{headerShown: false,}}>
                {props => <PinLogin {...props} routeCallBack={routeCallBack} />}
        </Stack.Screen>
    </Stack.Navigator>
  );
};

const HomepageStack = () => (
  <Stack.Navigator initialRouteName={BOTTOM_TAB_NAVIGATION}  >
    <Stack.Screen
      name={NOTES}
      component={Notes}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={RESET_PASSWORD}
      component={ResetPassword}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={ADDEDITNOTE}
      component={AddEditNote}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={WORKFLOW}
      component={WorkFlow}
      options={{
        headerShown: true,
      }}
    />
        <Stack.Screen
      name={LABORTIMESHEET}
      component={LaborTimeSheet}
      options={{
         headerShown: false,
      }}
    />
    <Stack.Screen
      name={LIBRARY}
      component={Library}
      options={{
        headerShown: true,
      }}
    />
    <Stack.Screen
      name={TAGSEARCH}
      component={TagSearch}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={SUPPORT_CHATS}
      component={SupportChats}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={EQUIPMENT}
      component={Equipment}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={ADD_WORKFLOW_PAGE}
      component={AddWorkFlowPage}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={BOTTOM_TAB_NAVIGATION}
      component={BottomtabsNavigation}
      options={{
        headerShown: false,
        gestureEnabled: false,
      }}
    />
    <Stack.Screen
      name={TOP_TABS_NAVIGATION}
      component={TopTabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    {/* <Stack.Screen
      name={DYNAMIC_HEADER}
      component={DynamicHeader}
      options={{
        headerShown: false,
      }}
    /> */}
    <Stack.Screen
      name={INFO_CUSTOMER}
      component={CustInfo}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={LIBRARY_CUSTOMER}
      component={CustLibrary}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={SETTINGS_CUSTOMER}
      component={CustSettings}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={CUSTOMERCONTACTS}
      component={CustomerContacts}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'CUST_EQUIPMENTS'}
      component={CustEquipments}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={ADDTECHNICIAN}
      component={AddTechnician}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={VIDEOROOM}
      component={Videoroom}
      options={{
        headerShown: true,
      }}
    />
    <Stack.Screen
      name={'CustomerEditScreen'}
      component={CustomerEditScreen}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={ADDEQUIPMENT}
      component={AddEquipment}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={DBTRANSACTION}
      component={DbTransaction}
      options={{
        headerShown: false
      }}
    />

        <Stack.Screen
      name={Strings.REPORTABUG}
      component={ReportBug}
      options={{
        headerShown: false
      }}
    />

    <Stack.Screen
      name={DYNAMICTABLEINFO}
      component={DynamicTableInfo}
      options={{
        headerShown: false
      }}
    />
    <Stack.Screen
      name={PARTSDETAILS}
      component={PartsDetails}
      options={{
        headerShown: false
      }}
    />
    <Stack.Screen
      name={LABORDETAILS}
      component={LaborDetails}
      options={{
        headerShown: false
      }}
    />
     <Stack.Screen
      name={PARTSSCREEN}
      component={PartsScreen}
      options={{
        headerShown: false
      }}
    />
    <Stack.Screen
      name={LABORSCREEN}
      component={LaborScreen}
      options={{
        headerShown: false
      }}
    />
    
    <Stack.Screen
      name={Strings.EQUIPMENT_INFO}
      component={EquipmentInfo}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={Strings.WOLISTIMAGESCREEN}
      component={WoListImageScreen}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={Strings.EQUIPMENT_LIBRARY}
      component={EquipmentLibrary}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={Strings.EQUIPMENT_NOTES}
      component={EquipmentNotes}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={Strings.CREATE_WORKORDER}
      component={CreateWorkOrderScreen}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={Strings.CURRENT_MEMBER}
      component={CurrentMembers}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={Strings.CUSTOMER_EDIT}
      component={CustomerEditScreen}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={Strings.CREATE_WORKORDER_UI}
      component={CreateWorkOrderUi}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={Strings.CUSTOMER_CONTACT}
      component={CustomerContact}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={Strings.ALL_CUSTOMERS}
      component={AllCustomers}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={Strings.FULLSCREENWITHZOOM}
      component={FullScreenWithZoom}
      options={{
        headerShown: false,
      }}
    />
    
    <Stack.Screen
      name={Strings.ALL_Techs}
      component={AllTechnicians}
      options={{
        headerShown: false,
      }}
    />

    <Stack.Screen
      name={Strings.EQUIPMENT_WORKFLOWS}
      component={EquipmentWorkFlows}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={Strings.TOP_EQUIP_TABS_NAVIGATION}
      component={TopEquipTabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={TOP_CUST_TABS_NAVIGATION}
      component={TopCustTabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={ADDEMAIL}
      component={AddEmail}
      options={{
        headerShown: true,
      }}
    />
    <Stack.Screen
      name={CHATSCREEN}
      component={ChatScreen}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={PDFVIEW}
      component={MyPDFViewer}
      options={{
        headerShown: true,
        headerTitleAlign: 'center',
      }}
    />
    <Stack.Screen
      name={PDFCOMVIEW}
      component={PdfComView}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={CREATEEQUIPMENT}
      component={CreateEquipment}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={ENTERPASSCODE}
      component={EnterPassCode}
      options={{
        headerShown: false,
      }}
    />
    {/* 
    <Stack.Screen
      name={LOGIN}
      component={Login}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name="PinLogin"
      component={PinLogin}
      options={{
        headerShown: false,
      }}
    /> */}
  </Stack.Navigator>
);

const Navigation = ({navData}) => {
  const [user, setUser] = React.useState('');
  const [initialState, setInitialState] = React.useState(undefined);
  const [isReady, setIsReady] = React.useState(false);
    const [trainingValue, setTrainingValue] = React.useState(false);

  const {isPinVerified, handlePinVerification} = UseAppContext();

  const checkUser = async () => {
    let checked = await getUserFromStorageAsync('isChecked');
    let id = useLoginDetailsStore()?.[Strings.EMPID];
    setUser(checked === true ? id : undefined);
  };

  const extractDate = timestamp => timestamp.split(' ')[0];

  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const deleteNavigationDataHandler = async () => {
    const savedTimestamp = await getUserFromStorageAsync(
      Strings.FORMATTEDLOGINDATE,
    );
    const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);
    const today = getTodayDate();

    if (savedTimestamp) {
      const savedDate = extractDate(savedTimestamp);

      if (state && savedDate !== today) {
        await removeUserFromStorageAsync(Strings.PERSISTENCE_KEY);
      }
    }
  };

  // Load saved navigation state and check user when app starts
  React.useEffect(() => {
    const prepare = async () => {
      let checked = await getUserFromStorageAsync('isChecked');
      let id = useLoginDetailsStore.getState()?.[Strings.EMPID];
      setUser(checked === true ? id : undefined);
      setIsReady(true);
    };
    deleteNavigationDataHandler();
    prepare();
  }, []);

  if (!isReady) return null; // or splash

  const routeCallBack = async (isVerified, state) => {
    handlePinVerification(isVerified);
    // try {
    //   const state = await getUserFromStorageAsync(Strings.PERSISTENCE_KEY);

    //   if (state) {
    //     setInitialState(state);
    //   } else {
    //     setInitialState(undefined);
    //   }
    // } catch (e) {
    //   setInitialState(undefined);
    // }
  };

  return (
    <>
      {isPinVerified ? (
        <NavigationContainer
          key={'app'}
          // initialState={navData ?? undefined}
          onStateChange={async state => {
            // await saveUserInLocalStorageAsync(state, Strings.PERSISTENCE_KEY);
          }}>
          <Stack.Navigator    screenOptions={{
          headerShown: false,
        }}>
            <Stack.Screen
              name={'Homepage'}
              component={HomepageStack}
              options={{
                headerShown: false,
              }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <NavigationContainer key={'auth'}>
          <Stack.Navigator>
            <Stack.Screen
              name={'Authpage'}
              options={{
                headerShown: false,
              }}>
              {props => <AuthStack {...props} routeCallBack={routeCallBack} />}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      )}
    </>
  );
};
export default Navigation;

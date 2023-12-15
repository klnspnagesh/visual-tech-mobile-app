import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Login from '../screens/login/Login';
import BottomtabsNavigation from './BottomtabsNavigation';
import ForgetPassword from '../screens/login/ForgetPassword';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import Equipment from '../screens/equipment/Equipment';
import Customer from '../screens/customer/Customer';
import Notes from '../screens/notes/Notes';
import AddEditNote from '../screens/notes/AddEditNote';
import {
  LOGIN,
  FORGET_PASSWORD,
  BOTTOM_TAB_NAVIGATION,
  DYNAMIC_HEADER,
  CUSTOMER,
  WORKFLOW,
  EQUIPMENT,
  LIBRARY,
  NOTES,
  SUPPORT_CHATS,
  ADDEDITNOTE,
  TOP_TABS_NAVIGATION,
  ADDTECHNICIAN,
  ADDEMAIL,
  CHATSCREEN,
  VIDEOROOM,
  TAGSEARCH,
  INFO_CUSTOMER,
  LIBRARY_CUSTOMER,
  SETTINGS_CUSTOMER,
  TOP_CUST_TABS_NAVIGATION,
  PDFVIEW,
  DBTRANSACTION,
  ADDCALL,
} from '../utils/constants';
import TopTabsNavigation from '../navigation/TopTabsNavigation';
import TopCustTabsNavigation from './TopCustTabsNavigation';
import DynamicHeader from '../components/molecules/DynamicHeader';
import AddTechnician from '../screens/communication/Chats/AddTechnician';
import AddEmail from '../screens/communication/Emails/AddEmail';
import ChatScreen from '../screens/communication/Chats/ChatScreen/ChatScreen';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import Videoroom from '../screens/communication/Calls/Videoroom';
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
import WorkorderHistory from '../screens/customer/info/wohistory/WorkorderHistory';
const Stack = createNativeStackNavigator();

const AuthStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name={LOGIN}
      component={Login}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={FORGET_PASSWORD}
      component={ForgetPassword}
      options={{
        headerShown: false,
      }}
    />
  </Stack.Navigator>
);

const HomepageStack = () => (
  <Stack.Navigator initialRouteName={BOTTOM_TAB_NAVIGATION}>
    <Stack.Screen
      name={LOGIN}
      component={Login}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_INFO'}
      component={EquipmentInfo}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_LIBRARY'}
      component={EquipmentLibrary}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_NOTES'}
      component={EquipmentNotes}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_WORKFLOWS'}
      component={EquipmentWorkFlows}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'TOP_EQUIP_TABS_NAVIGATION'}
      component={TopEquipTabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={FORGET_PASSWORD}
      component={ForgetPassword}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={NOTES}
      component={Notes}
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
      name={EQUIPMENT}
      component={Equipment}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={CUSTOMER}
      component={Customer}
      options={{
        headerShown: true,
      }}
    />
    <Stack.Screen
      name={BOTTOM_TAB_NAVIGATION}
      component={BottomtabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={TOP_TABS_NAVIGATION}
      component={TopTabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={DYNAMIC_HEADER}
      component={DynamicHeader}
      options={{
        headerShown: false,
      }}
    />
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
      name={NOTES}
      component={Notes}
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
      name={CUSTOMER}
      component={Customer}
      options={{
        headerShown: true,
      }}
    />
    <Stack.Screen
      name={BOTTOM_TAB_NAVIGATION}
      component={BottomtabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={TOP_TABS_NAVIGATION}
      component={TopTabsNavigation}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={DYNAMIC_HEADER}
      component={DynamicHeader}
      options={{
        headerShown: false,
      }}
    />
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
      name={ADDTECHNICIAN}
      component={AddTechnician}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={DBTRANSACTION}
      component={DbTransaction}
      options={{
        headerShown: true,
        headerStyle: {backgroundColor: Colors.blue_6},
        headerTitleStyle: {color: Colors.white},
        headerTintColor: Colors.white,
      }}
    />

    <Stack.Screen
      name={'CUST_WO_HISTORY'}
      component={WorkorderHistory}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_INFO'}
      component={EquipmentInfo}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_LIBRARY'}
      component={EquipmentLibrary}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_NOTES'}
      component={EquipmentNotes}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'EQUIPMENT_WORKFLOWS'}
      component={EquipmentWorkFlows}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={'TOP_EQUIP_TABS_NAVIGATION'}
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
      }}
    />
  </Stack.Navigator>
);
const Navigation = () => {
  const [user, setUser] = React.useState('');

  const checkUser = async () => {
    let checked = await getUserFromStorageAsync('isChecked');
    let id = await getUserFromStorageAsync('EmpID');
    setUser(checked === true ? id : undefined);
  };

  React.useEffect(() => {
    checkUser();
  }, []);

  return (
    <NavigationContainer>
      {user !== '' && (
        <Stack.Navigator
          initialRouteName={user != undefined ? 'Homepage' : 'Authpage'}>
          <Stack.Screen
            name={'Authpage'}
            component={AuthStack}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name={'Homepage'}
            component={HomepageStack}
            options={{
              headerShown: false,
            }}
          />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
};
export default Navigation;

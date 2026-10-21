import React, { useRef } from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Login from '../screens/login/Login';
import DrawerNavigation from './DrawerNavigation';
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
  WORKFLOW,
  EQUIPMENT,
  LIBRARY,
  NOTES,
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
  DBTRANSACTION,
  NETWORKLOGS,
  CREATEEQUIPMENT,
  CREATEWARRANTY,
  WARRANTYINFO,
  ADD_WORKFLOW_PAGE,
  ADDEQUIPMENT,
  CUSTOMERCONTACTS,
  RESET_PASSWORD,
  ENTERPASSCODE,
  PDFCOMVIEW,
  FILEPREVIEW,
  DYNAMICTABLEINFO,
  PARTSDETAILS,
  LABORDETAILS,
  PARTSSCREEN,
  LABORSCREEN,
  LABORTIMESHEET,
  EDITLABORTIMESHEET,
  GLOBALSEARCH,
  APPLY_COLLECT_PAYMENTS,
} from '../utils/constants';
import EditLabourTimeScreen from '../screens/Labors/EditLabourTimeScreen';
import TopTabsNavigation from '../navigation/TopTabsNavigation';
import TopCustTabsNavigation from './TopCustTabsNavigation';
import AddTechnician from '../screens/communication/Chats/AddTechnician';
import AddEmail from '../screens/communication/Emails/AddEmail';
import ChatScreen from '../screens/communication/Chats/ChatScreen/ChatScreen';
import TagSearch from '../screens/workorder/search/TagSearch';
import CustInfo from '../screens/customer/info/CustInfo';
import CustLibrary from '../screens/customer/library/CustLibrary';
import CustSettings from '../screens/customer/settings/CustSettings';

import DbTransaction from '../sqlDatabase/LocalDbComponents/DbTransaction';
import EquipmentInfo from '../screens/equipment/info/EquipmentInfo';
import ChartFullScreen from '../screens/charts/ChartFullScreen';
import EquipmentLibrary from '../screens/equipment/library/EquipmentLibrary';
import EquipmentNotes from '../screens/equipment/notes/EquipmentNotes';
import EquipmentWorkFlows from '../screens/equipment/workflows/EquipmentWorkFlows';
import TopEquipTabsNavigation from './TopEquipTabsNavigation';
import Videoroom from '../screens/communication/Calls/Videoroom';
import Strings from '../utils/Strings';
import CustEquipments from '../screens/customer/equipments/CustEquipments';
import CreateEquipment from '../screens/equipment/CreateEquipment';
import CreateWarrantyScreen from '../screens/warranty/CreateWarrantyScreen';
import WarrantyInfo from '../screens/warranty/WarrantyDetails/WarrantyInfo';
import PinLogin from '../screens/login/PinLogin';
import AddEquipment from '../screens/equipment/components/AddEquipment';
import CreateWorkOrderScreen from '../screens/workorder/workorder/createWo/CreateWorkOrderScreen';
import CreateWorkOrderUi from '../screens/workorder/workorder/createWo/CreateWorkOrderUi';
import {EstimateDetailsScreen, CreateEstimateScreen, EstimateEditSectionsScreen} from '../screens/estimate';
import {LaborCatalogScreen, LaborCatalogDetailsScreen} from '../screens/catalogs';
import CreateTaskScreen from '../screens/task/createTask/CreateTaskScreen';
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
import ReportBug from '../utils/ReportBug';
import NetworkLogsScreen from '../utils/NetworkLogsScreen';
import PartsDetails from '../screens/Parts/PartsDetails';
import LaborDetails from '../screens/Labors/LaborDetails';
import PartsScreen from '../screens/Parts/PartsScreen';
import LaborScreen from '../screens/Labors/LaborScreen';
import ApplyAndCollectPayments from '../screens/payments/ApplyAndCollectPayments';
import { getPassCodePin } from '../screens/login/pinStore';
import LaborTimeSheet from '../screens/Labors/LaborTimeSheet';
import FullScreenWithZoom from '../screens/workorder/modals/wolistimagemodal/FullScreenWithZoom';
import  { WoListImageScreen } from '../screens/workorder/modals/wolistimagemodal/WoListImageScreen';
import FilePreviewScreen from '../screens/workorder/modals/wolistimagemodal/FilePreviewScreen';
import { useLoginDetailsStore } from '../store/globalStore';
import GlobalSearch from '../screens/workorder/search/GlobalSearch';
import { useGlobalSessionStore } from '../store/globalStore';
import { useReactNavigationDevTools } from '@rozenite/react-navigation-plugin';


const RootStack = createNativeStackNavigator();
const AuthStack = createNativeStackNavigator();
const ProtectedStack = createNativeStackNavigator();

/**
 * 1. Logged-Out Sub-Flow
 */
const AuthStackLayout = () => {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name={LOGIN} component={Login} />
      <AuthStack.Screen name={FORGET_PASSWORD} component={ForgetPassword}  />
    </AuthStack.Navigator>
  );
}
 

/**
 * 2. Logged-In Protected Sub-Flow
 * Both change settings screens live here so they stack cleanly on top of your tabs.
 */
const ProtectedStackLayout = () => {
  return (
    <ProtectedStack.Navigator screenOptions={{ headerShown: false }}>
      <ProtectedStack.Screen name={BOTTOM_TAB_NAVIGATION} component={DrawerNavigation} options={{ gestureEnabled: false, }} />
      
      {/* Accessible via navigation.navigate('ChangePassword') from Home/Profile */}
      <ProtectedStack.Screen name={RESET_PASSWORD} component={ResetPassword} />
      
      {/* Accessible via navigation.navigate('ChangePin') from Home/Profile */}
      <ProtectedStack.Screen name="PinLogin" component={PinLogin} /> 
      {/* PinLogin screen need to keep in mind to test after the login from pin manger, after that only this comments needs to be remove */}

      <ProtectedStack.Screen name={NOTES} component={Notes} />
      <ProtectedStack.Screen name={ADDEDITNOTE} component={AddEditNote} />
      <ProtectedStack.Screen name={WORKFLOW} component={WorkFlow} />
      <ProtectedStack.Screen name={LABORTIMESHEET} component={LaborTimeSheet} />
      <ProtectedStack.Screen name={LIBRARY} component={Library} />
      <ProtectedStack.Screen name={TAGSEARCH} component={TagSearch} />
      <ProtectedStack.Screen name={EQUIPMENT} component={Equipment} />
      <ProtectedStack.Screen name={ADD_WORKFLOW_PAGE} component={AddWorkFlowPage} />
      <ProtectedStack.Screen name={TOP_TABS_NAVIGATION} component={TopTabsNavigation} />
      <ProtectedStack.Screen name={INFO_CUSTOMER} component={CustInfo} />
      <ProtectedStack.Screen name={LIBRARY_CUSTOMER} component={CustLibrary} />
      <ProtectedStack.Screen name={SETTINGS_CUSTOMER} component={CustSettings} />
      <ProtectedStack.Screen name={CUSTOMERCONTACTS} component={CustomerContacts} />
      <ProtectedStack.Screen name={'CUST_EQUIPMENTS'} component={CustEquipments} />
      <ProtectedStack.Screen name={ADDTECHNICIAN} component={AddTechnician} />
      <ProtectedStack.Screen name={VIDEOROOM} component={Videoroom} />
      <ProtectedStack.Screen name={'CustomerEditScreen'} component={CustomerEditScreen} />
      <ProtectedStack.Screen name={ADDEQUIPMENT} component={AddEquipment} />
      <ProtectedStack.Screen name={DBTRANSACTION} component={DbTransaction} />
      <ProtectedStack.Screen name={Strings.REPORTABUG} component={ReportBug} />
      <ProtectedStack.Screen name={DYNAMICTABLEINFO} component={DynamicTableInfo} />
      <ProtectedStack.Screen name={PARTSDETAILS} component={PartsDetails} />
      <ProtectedStack.Screen name={LABORDETAILS} component={LaborDetails} />
      <ProtectedStack.Screen name={PARTSSCREEN} component={PartsScreen} />
      <ProtectedStack.Screen name={LABORSCREEN} component={LaborScreen} />
      <ProtectedStack.Screen name={Strings.EQUIPMENT_INFO} component={EquipmentInfo} />
      <ProtectedStack.Screen name={Strings.CHART_FULLSCREEN} component={ChartFullScreen} />
      <ProtectedStack.Screen name={Strings.WOLISTIMAGESCREEN} component={WoListImageScreen} />
      <ProtectedStack.Screen name={Strings.EQUIPMENT_LIBRARY} component={EquipmentLibrary} />
      <ProtectedStack.Screen name={Strings.EQUIPMENT_NOTES} component={EquipmentNotes} />
      <ProtectedStack.Screen name={Strings.CREATE_WORKORDER} component={CreateWorkOrderScreen} />
      <ProtectedStack.Screen name={Strings.CURRENT_MEMBER} component={CurrentMembers} />
      <ProtectedStack.Screen name={Strings.CREATE_WORKORDER_UI} component={CreateWorkOrderUi} />
      <ProtectedStack.Screen name={Strings.CREATE_ESTIMATE_SCREEN} component={CreateEstimateScreen} />
      <ProtectedStack.Screen name={Strings.ESTIMATE_DETAILS} component={EstimateDetailsScreen} />
      <ProtectedStack.Screen name={Strings.ESTIMATE_EDIT_SECTIONS} component={EstimateEditSectionsScreen} />
      <ProtectedStack.Screen name={Strings.LABOR_CATALOG_SCREEN} component={LaborCatalogScreen} />
      <ProtectedStack.Screen name={Strings.LABOR_CATALOG_DETAILS_SCREEN} component={LaborCatalogDetailsScreen} />
      {/* Miscellaneous / Flat Rate Catalogs: the labor screens, configured by route name (catalogTypes SERVICE_CATALOGS). */}
      <ProtectedStack.Screen name={Strings.MISC_CATALOG_SCREEN} component={LaborCatalogScreen} />
      <ProtectedStack.Screen name={Strings.MISC_CATALOG_DETAILS_SCREEN} component={LaborCatalogDetailsScreen} />
      <ProtectedStack.Screen name={Strings.FLAT_RATE_CATALOG_SCREEN} component={LaborCatalogScreen} />
      <ProtectedStack.Screen name={Strings.FLAT_RATE_CATALOG_DETAILS_SCREEN} component={LaborCatalogDetailsScreen} />
      <ProtectedStack.Screen name={Strings.CREATE_TASK_UI} component={CreateTaskScreen} />
      <ProtectedStack.Screen name={Strings.CUSTOMER_CONTACT} component={CustomerContact} />
      <ProtectedStack.Screen name={Strings.ALL_CUSTOMERS} component={AllCustomers} />
      <ProtectedStack.Screen name={Strings.FULLSCREENWITHZOOM} component={FullScreenWithZoom} />
      <ProtectedStack.Screen name={Strings.ALL_Techs} component={AllTechnicians} />
      <ProtectedStack.Screen name={Strings.EQUIPMENT_WORKFLOWS} component={EquipmentWorkFlows} />
      <ProtectedStack.Screen name={Strings.TOP_EQUIP_TABS_NAVIGATION} component={TopEquipTabsNavigation} />
      <ProtectedStack.Screen name={TOP_CUST_TABS_NAVIGATION} component={TopCustTabsNavigation} />
      <ProtectedStack.Screen name={ADDEMAIL} component={AddEmail} />
      <ProtectedStack.Screen name={CHATSCREEN} component={ChatScreen} />
      <ProtectedStack.Screen name={PDFCOMVIEW} component={PdfComView} />
      <ProtectedStack.Screen name={FILEPREVIEW} component={FilePreviewScreen} />
      <ProtectedStack.Screen name={CREATEEQUIPMENT} component={CreateEquipment} />
      <ProtectedStack.Screen name={EDITLABORTIMESHEET} component={EditLabourTimeScreen} />
      <ProtectedStack.Screen name={GLOBALSEARCH} component={GlobalSearch} />
      <ProtectedStack.Screen name={CREATEWARRANTY} component={CreateWarrantyScreen} />
      <ProtectedStack.Screen name={WARRANTYINFO} component={WarrantyInfo} />
      <ProtectedStack.Screen name={APPLY_COLLECT_PAYMENTS} component={ApplyAndCollectPayments} />
      <ProtectedStack.Screen name={NETWORKLOGS} component={NetworkLogsScreen} />

      
    </ProtectedStack.Navigator>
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
      name={EDITLABORTIMESHEET}
      component={EditLabourTimeScreen}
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
      name={GLOBALSEARCH}
      component={GlobalSearch}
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
      component={DrawerNavigation}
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
      name={APPLY_COLLECT_PAYMENTS}
      component={ApplyAndCollectPayments}
      options={{
        headerShown: false
      }}
    />
    <Stack.Screen
      name={EDIT_PAYMENT}
      component={EditPaymentScreen}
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
      name={Strings.CHART_FULLSCREEN}
      component={ChartFullScreen}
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
      name={CREATEWARRANTY}
      component={CreateWarrantyScreen}
      options={{
        headerShown: false,
      }}
    />
    <Stack.Screen
      name={WARRANTYINFO}
      component={WarrantyInfo}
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

/**
 * 3. Global Controller
 */
const Navigation = () => {
  
  const navigationRef = useRef(null);
  const isLoggedIn = useGlobalSessionStore((state) => state.isLoggedIn);
  const isSetPasscode = useGlobalSessionStore((state) => state.isSetPasscode);
  const isPasscodeVerified = useGlobalSessionStore((state) => state.isPasscodeVerified);
  

  // Enable React Navigation DevTools in development
  useReactNavigationDevTools({ ref: navigationRef });


  return (

    <NavigationContainer key={'app'} ref={navigationRef}>
       <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {!isLoggedIn ? (
          // STEP 1: Logged Out
          <RootStack.Screen name="AuthFlow" component={AuthStackLayout} />
        ) : !isSetPasscode ? (
          // STEP 2: Logged In for the first time, must make a PIN
          <RootStack.Screen name="PinLogin" component={PinLogin} />
        ) : !isPasscodeVerified ? (
          // STEP 3: Returning User, must verify existing PIN
          <RootStack.Screen name={ENTERPASSCODE} component={EnterPassCode} />
        ) : (
          // STEP 4: Fully Authenticated Application
          <RootStack.Screen name="AppFlow" component={ProtectedStackLayout} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
};
export default Navigation;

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
  ADDEDITNOTE,
  TOP_TABS_NAVIGATION,
  ADDTECHNICIAN,
  ADDCALL,
  ADDEMAIL,
  CHATSCREEN,
} from '../utils/constants';
import TopTabsNavigation from '../navigation/TopTabsNavigation';
import DynamicHeader from '../components/molecules/DynamicHeader';
import AddTechnician from '../screens/communication/Chats/AddTechnician';
import AddCall from '../screens/communication/Calls/AddCall';
import AddEmail from '../screens/communication/Emails/AddEmail';
import ChatScreen from '../screens/communication/Chats/ChatScreen/ChatScreen';
import InternetConnectionAlert from 'react-native-internet-connection-alert';
import {getUserFromStorageAsync} from '../services/LocalStorage';

const Stack = createNativeStackNavigator();

const Navigation = () => {
  const [user, setUser] = React.useState('');
  const checkUser = async () => {
    // eslint-disable-next-line no-shadow
    let user = await getUserFromStorageAsync('EmpID');
    if (user !== undefined) {
      setUser(user);
    } else {
      setUser(undefined);
    }
  };

  React.useEffect(() => {
    checkUser();
  }, []);

  return (
    <InternetConnectionAlert
      onChange={connectionState => {}}
      title=""
      message={'you are currently offline'}
      closeInterval={4000}
      inactiveStatusBarBackgroundColor="#1A60A3">
      {user !== '' && (
        <NavigationContainer>
          <Stack.Navigator initialRouteName={user ? BOTTOM_TAB_NAVIGATION : LOGIN}>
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
              name={ADDTECHNICIAN}
              component={AddTechnician}
              options={{
                headerShown: false,
              }}
            />
            <Stack.Screen
              name={ADDCALL}
              component={AddCall}
              options={{
                headerShown: true,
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
          </Stack.Navigator>
        </NavigationContainer>
      )}
    </InternetConnectionAlert>
  );
};
export default Navigation;

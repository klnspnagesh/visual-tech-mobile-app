import React, {useEffect} from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  IconSizes,
  FlexProps,
  JustifyContentProps,
  alignProps,
} from '../utils/Values';
import {Dimensions, SafeAreaView, StyleSheet} from 'react-native';
import {Image} from 'react-native';
import {
  WORK_ORDER_DETAILS,
  WORK_FLOW,
  LIBRARYs,
  WORKFLOWS,
} from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import Colors from '../utils/Colors';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import insertattachmentlistFn from '../sqlDatabase/LocalDbComponents/DbAttachments';
import {getDownloadData} from '../services/WorkOrderService';
import {
  insertWorkorderWorkflows,
  insertWorkorderWorkflowstep,
} from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import Loader from '../utils/Loader';
import db from '../sqlDatabase/SqliteMainDb';
import { Varaitions } from '../utils/constants';

const screenWidth = Dimensions.get('window').width;
const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';
import RNFS from 'react-native-fs';
import insertWorkorderlistFn from '../sqlDatabase/LocalDbComponents/DbWorkOrder';

const Tab = createMaterialTopTabNavigator();

const renderWoDetails = (route, navigation, _title) =>
  _title === WORK_ORDER_DETAILS && (
    <WorkOrderDetails
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );
const renderWorkFlows = (route, navigation, _title) =>
  _title === WORKFLOWS && (
    <WorkFlow
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );

const renderLibrary = (route, navigation, _title) =>
  _title === LIBRARYs && (
    <Library
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );

const TopTabsNavigation = ({route, navigation}) => {
  const [focusEffectCompleted, setFocusEffectCompleted] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [_title, setTitle] = React.useState(WORK_ORDER_DETAILS);
  const [params, setParams] = React.useState(
    route?.params?.params ? route?.params?.params : route?.params,
  );
  const [jobStatus, setJobStatus] = React.useState(route?.params?.jobStatus);

  const WorkflowComponent = () => renderWorkFlows(route, navigation, _title);

  const LibraryComponent = () => renderLibrary(route, navigation, _title);

  const WorkdetailsComponent = () => renderWoDetails(route, navigation, _title);

  // let orientation = HandleModeChange();
  // const [tabwidth, settabwidth] = React.useState(orientation);
// console.log(tabwidth,"orientation_change")
const [orientation,setOrientation] = React.useState(null);


  const handleBIcon = (focused, tabName) => {
    if (tabName === WORK_ORDER_DETAILS) {
      return (
        <Image
          source={focused ? require(FilledDoc) : require(UnFilledDoc)}
          size={IconSizes.SMALL}
        />
      );
    }

    if (tabName === WORK_FLOW) {
      return (
        <Image
          source={focused ? require(FilledWrench) : require(UnFilledWrench)}
          size={IconSizes.SMALL}
        />
      );
    }
    if (tabName === LIBRARYs) {
      return (
        <Image
          source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
          size={IconSizes.SMALL}
        />
      );
    }
  };

  const WoStatusFun = res => {
    if (res?.data?.status) {
      setJobStatus(res?.data?.status);
      setParams({...params, jobStatus: res?.data?.status});
    }
  };

  const addAttachmentsfromServer = async attachments => {
    try {
      const companyId = await getUserFromStorageAsync('companyId');

      for (const element of attachments) {
        const folderName = 'ninepack';
        const externalDir = RNFS.ExternalDirectoryPath;
        const folderPath = `${externalDir}/${folderName}`;
        const filePath = `${folderPath}/${element.attachment_name}`;
        // Check if the file already exists
        const fileExists = await RNFS.exists(filePath);

        const inpObj = {
          file_type: element.file_type,
          filename: element.attachment_name,
          content: element.thumbnail,
          technician: element.technician_id,
          customer: element.customer_id,
          workorder: element.workorder_id,
          equipment: element.equipment_id,
          workorder_workflow: element.workorder_workflow_id,
          workorder_step: element.workorder_step_id,
        };
        if (fileExists) {
          try {
            await RNFS.unlink(filePath);
          } catch (error) {}
        }

        const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
          inpObj.filename,
          inpObj.content,
        );
        try {
          const localAttachFun = await insertattachmentlistFn(
            element,
            inpObj,
            localfileattachmentsoriginal,
            localfileattachmentsoriginal,
            companyId,
          );
        } catch (error) {}
      }
    } catch (error) {}
  };
  const memoizedParams = React.useMemo(
    () => route?.params?.params ?? route?.params,
    [route.params],
  );

  useEffect(() => {
    const fetchData = async () => {
      const paramspath = route?.params?.params
        ? route.params.params.sono
        : route.params.sono;

      db.transaction(async tx => {
        tx.executeSql(
          'SELECT work_order_id FROM work_order WHERE work_order_id = ?',
          [paramspath],
          async (tx, results) => {
            try {
              const count = results.rows.length;
              console.log(count, 'linecont');
              if (count === 0) {
                const user = await getUserFromStorageAsync(Strings.EMPID);
                const resDownload = await getDownloadData(user, paramspath);
                console.log(resDownload, 'line187');
                await Promise.all([
                  insertWorkorderlistFn(resDownload?.data),
                  insertWorkorderWorkflows(resDownload?.data?.woWorkflow),
                  insertWorkorderWorkflowstep(
                    resDownload?.data?.woWorkflowStep,
                  ),
                ]);

                await addAttachmentsfromServer(
                  resDownload?.data?.attachmentResponse,
                );
              }
            } catch (error) {
              setLoading(false);
            } finally {
              setLoading(false);
              setFocusEffectCompleted(true);
            }
          },
        );
      });
    };

    fetchData();
  }, [route.params.params, route.params.sono]);

  const getOrientation = () => {
    const { width, height } = Dimensions.get(Varaitions.WINDOW);
    if (width > height) {
      setOrientation(Varaitions.LANDSCAPE);
    } else {
      setOrientation(Varaitions.PORTRAIT);
    }
  };

  useEffect(()=>{
    // settabwidth(orientation);
    const onOrientationChange = () => {
      getOrientation();
    };
    // Add event listener
    Dimensions.addEventListener(Varaitions.CHANGE, onOrientationChange);
    // Initial orientation check
    getOrientation();
  },
  [orientation]);

  if (loading) {
    return <Loader />;
  }

  if (!focusEffectCompleted) {
    return null;
  }

  return (
    <SafeAreaView style={styles.MainView}>
      <DynamicHeader
        title={_title}
        route={params}
        navigation={navigation}
        reload={''}
        jobStatus={jobStatus}
        handleWoStatusFun={WoStatusFun}
      />
      <Tab.Navigator
        // initialRouteName={
        //   route?.params?.screenName ? Strings.WORKFLOW : Strings.DETAILS
        // }
        screenOptions={{
          tabBarLabelStyle: {
            textTransform: 'none',
            fontFamily: FontsFamily.SOFIAPROBOLD,
            letterSpacing: LettersSpacing.NORMAL,
            fontSize: FontsValues.MEDIUM,
            height: 40,
          },
          tabBarScrollEnabled: true,
          tabBarItemStyle:{
            width: orientation === Varaitions.LANDSCAPE ? Dimensions.get(Varaitions.WINDOW).width / 3 :             (screenWidth * 33) / 100,
            flexDirection: FlexProps.DIRECTIONROW,
            height: 34,
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width: orientation === Varaitions.LANDSCAPE ? 200 : 100,
            marginLeft: 18,
            justifyContent: JustifyContentProps.CONTENTCENTER,
          },
          tabBarStyle: {
            elevation: 0,
            shadowOpacity: 0,
            justifyContent: alignProps.SPACEBETWEEN,
          },
          tabBarIconStyle: {
            height: 40,
          },
        }}>
        <Tab.Screen
          name={Strings.DETAILS}
          component={WorkdetailsComponent}
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER_DETAILS),
          }}
          listeners={() => setTitle(WORK_ORDER_DETAILS)}
        />

        <Tab.Screen
          name={Strings.WORKFLOW}
          component={() =>
            _title === WORKFLOWS && (
              <WorkFlow
                route={route.params.params !== undefined ? route.params : route}
                navigation={navigation}
                handleWoStatusFun={WoStatusFun}
                jobStatus={jobStatus}
              />
            )
          }
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_FLOW),
          }}
          listeners={() => setTitle(WORKFLOWS)}
        />

        <Tab.Screen
          name={Strings.LIBRARY}
          component={LibraryComponent}
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, LIBRARYs),
          }}
          listeners={() => setTitle(LIBRARYs)}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};

export default TopTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});

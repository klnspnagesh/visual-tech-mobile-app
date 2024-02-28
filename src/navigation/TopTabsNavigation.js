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
  MEDIA_CENTER,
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
import {Varaitions} from '../utils/constants';

const screenWidth = Dimensions.get(Varaitions.WINDOW).width;
const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookmark.png';
const UnFilledLibrary = '../assets/Images/bookmarklight.png';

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

const renderWorkFlows = (route, navigation, _title, jobStatus, WoStatusFun) =>
  _title === WORKFLOWS && (
    <WorkFlow
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
      handleWoStatusFun={WoStatusFun}
      jobStatus={jobStatus}
    />
  );

const renderLibrary = (route, navigation, _title) =>
  _title === MEDIA_CENTER && (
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

  const LibraryComponent = () => renderLibrary(route, navigation, _title);

  const WorkdetailsComponent = () => renderWoDetails(route, navigation, _title);

  const WorkFlowCompoenent = () =>
    renderWorkFlows(route, navigation, _title, jobStatus, WoStatusFun);

  const [orientation, setOrientation] = React.useState(null);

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
    if (tabName === MEDIA_CENTER) {
      return (
        <Image
          source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
          size={IconSizes.SMALL}
          style={styles.iconTop}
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
      const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);

      for (const element of attachments) {
        const folderName = Strings.NINEPACK;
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
          await insertattachmentlistFn(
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

  useEffect(() => {
    const fetchData = async () => {
      try {
        const paramspath = route?.params?.params
          ? route.params.params.sono
          : route.params.sono;

        await db.transaction(async tx => {
          const results = await executeSqlAsync(
            tx,
            'SELECT work_order_id FROM work_order WHERE work_order_id = ?',
            [paramspath],
          );

          const count = results.rows.length;

          if (count === 0) {
            const user = await getUserFromStorageAsync(Strings.EMPID);
            const resDownload = await getDownloadData(user, paramspath);

            await Promise.all([
              insertWorkorderlistFn(resDownload?.data),
              //insertuser
              //inserttechnician
              insertWorkorderWorkflows(resDownload?.data?.woWorkflow),
              insertWorkorderWorkflowstep(resDownload?.data?.woWorkflowStep),
            ]);

            addAttachmentsfromServer(resDownload?.data?.attachmentResponse);
          }
        });
      } catch (error) {
      } finally {
        setLoading(false);
        setFocusEffectCompleted(true);
      }
    };

    const executeSqlAsync = (tx, sql, params) => {
      return new Promise((resolve, reject) => {
        tx.executeSql(
          sql,
          params,
          (txn, results) => {
            resolve(results);
          },
          error => {
            reject(error);
          },
        );
      });
    };

    fetchData();
  }, [route.params.params, route.params.sono]);

  const getOrientation = () => {
    const {width, height} = Dimensions.get(Varaitions.WINDOW);
    if (width > height) {
      setOrientation(Varaitions.LANDSCAPE);
    } else {
      setOrientation(Varaitions.PORTRAIT);
    }
  };

  useEffect(() => {
    const onOrientationChange = () => {
      getOrientation();
    };
    // Add event listener
    Dimensions.addEventListener(Varaitions.CHANGE, onOrientationChange);
    // Initial orientation check
    getOrientation();
  }, [orientation]);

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
        screenOptions={{
          tabBarLabelStyle: {
            textTransform: Strings.NONE,
            fontFamily: FontsFamily.SOFIAPROBOLD,
            letterSpacing: LettersSpacing.NORMAL,
            fontSize: FontsValues.SMALL,
            height: 40,
            paddingTop:4,
          },
          tabBarScrollEnabled: true,
          tabBarItemStyle: {
            width:
              orientation === Varaitions.LANDSCAPE
                ? Dimensions.get(Varaitions.WINDOW).width / 3
                : (screenWidth * 33) / 100,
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
          component={WorkFlowCompoenent}
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_FLOW),
          }}
          listeners={() => setTitle(WORKFLOWS)}
        />

        <Tab.Screen
          name={Strings.MEDIACENTER2}
          component={LibraryComponent}
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, MEDIA_CENTER),
          }}
          listeners={() => setTitle(MEDIA_CENTER)}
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
  iconTop:{
    marginTop:4,
  },
});

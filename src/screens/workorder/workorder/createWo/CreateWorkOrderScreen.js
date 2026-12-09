import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme, Surface, buttonPaint, useThemeColors} from '../../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
} from '../../../../utils/Values';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import Strings from '../../../../utils/Strings';
import CustomText from '../../../../components/atoms/CustomText';
import {HandleModeChange} from '../../../../utils/OrientationChange';

import DuplicateWoCreationModal from './DuplicateWoCreationModal';
import Colors from '../../../../utils/Colors';
import {useFontSize} from '../../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../../components/organisms/WorkOrderSkeleton';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {getCustomerNamesBatch} from '../../../../utils/CustomerNameById';
import {fetchWoListBasedOnTech} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import CommonSyncIcon from './CommonSyncIcon';
import DataSyncModal from '../../../../components/organisms/DataSyncModal';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { moderateScale, isTablet, scale } from '../../../../utils/Responsive';
import Search from '../../search/Search';
import { notesTagsTypes } from '../../../../utils/constants';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import Walkthrough from '../../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import { CREATE_WORK_ORDER_TOUR_ID, CREATE_WORK_ORDER_WALKTHROUGH_STEPS } from './CreateWorkOrderWalkthrough';
import { useRenamedText } from '../../../../Hooks/usePageNames';

const getDisplayId = item => {
  const interfaceNo = item?.interface_number;
  return !interfaceNo || interfaceNo == '0' ? item?.work_order_id : interfaceNo;
};

// Rows from fetchWoListBasedOnTech have no `id`; assignment_id is unique per row.
const keyExtractor = (item, index) =>
  String(item?.assignment_id ?? item?.uuid_id ?? item?.work_order_id ?? index);

const DuplicateWoRow = React.memo(({item, fontSize, orientation, onPress}) => {
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const testId = work_order_test_ids.duplicate_wo_list_item(item?.work_order_id);
  // Every row registers; the tour points at the topmost one on screen.
  const duplicateTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_TOUR_ID, 'duplicate');
  return (
    <Pressable
      ref={duplicateTourRef}
      testID={testId}
      accessible={true}
      accessibilityLabel={testId}
      style={styles.centeredView}
      onPress={() => onPress(item)}>
      <View style={styles.woViewcreate(orientation)}>
        <View>
          <CustomText
            txtStyle={styles.woNameText(fontSize)}
            text={`${item?.name || ''} #${MathTruncHandler(getDisplayId(item))}`}
          />
        </View>

        <View style={styles.woCustNameandstatusView}>
          <View style={styles.wocustNameView}>
            <Text numberOfLines={1} style={styles.customerTextHeading(fontSize)}>
              {rt('Customer Name:')}
            </Text>
            <Text
              numberOfLines={1}
              style={styles.customerText(fontSize, orientation)}>
              {item?.customer_name}
            </Text>
          </View>
        </View>

        <View style={styles.woCustNameandstatusView}>
          <View style={styles.wocustNameView}>
            <Text style={styles.customerTextHeading(fontSize)}>
              Description:
              <Text style={styles.customerText(fontSize)} numberOfLines={2}>
                {' '}
                {item?.description}
              </Text>
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const CreateWorkOrderScreen = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const themeColors = useThemeColors();
  const [loading, setLoading] = React.useState(false);
  const [data, setData] = useState([]);
  const [filteredWorkorders, setFileteredWorkorders] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [selectedObj, setselectedObj] = useState(null);
  const [cID, setCID] = useState(data?.work_order_id);
  const [custID, setCustID] = useState(data?.customer_id);
  const [interfaceNo, setinterfaceNo] = useState(data?.interface_number);
   const isConnected = useIsConnected();
  let orientation = HandleModeChange();
  const {handleDuplicateModal, duplicateModalStatus} = WorkOrderUseContext();
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const syncTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_TOUR_ID, 'sync');
  const createNewTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_TOUR_ID, 'createNew');
  const searchTourRef = useWalkthroughTarget(CREATE_WORK_ORDER_TOUR_ID, 'search');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetchWoListBasedOnTech();
        if (res) {
          const customerMap = await getCustomerNamesBatch(res.map(item => item.customer_id));
          const updatedData = res.map(item => ({
            ...item,
            customer_name: customerMap[item.customer_id] ?? null,
          }));
          const filteredList = updatedData?.filter(
            item =>
              item?.reference_type !== notesTagsTypes.unapplied_time &&
              item?.assignmentStatus !== 'SUSPENDED'
          );
          setData(filteredList);
          setFileteredWorkorders(filteredList);
        }
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const DuplicateWo = useCallback(
    item => {
      handleDuplicateModal();
      setselectedObj(item);
      setCID(item?.work_order_id);
      setCustID(item?.customer_id);
      setinterfaceNo(item?.interface_number);
    },
    [handleDuplicateModal],
  );

  const renderItem = useCallback(
    ({item}) => (
      <DuplicateWoRow
        item={item}
        fontSize={fontSize}
        orientation={orientation}
        onPress={DuplicateWo}
      />
    ),
    [fontSize, orientation, DuplicateWo],
  );
 const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}

  const searchFilterFunction = (text) => {
    const lowercaseText = text?.toLowerCase();
    const matchedWorkorders = text
      ? [...data].filter(
        item =>
          item?.customer_name?.toLowerCase()?.includes(lowercaseText) ||
          item?.name?.toLowerCase()?.includes(lowercaseText) ||
          item?.interface_number?.toLowerCase()?.includes(lowercaseText) ||
          item?.description?.toLowerCase()?.includes(lowercaseText),
      )
      : data;
    setFileteredWorkorders(matchedWorkorders);
    setSearchText(text);
  }

  return (
    <View style={{flex:1,backgroundColor:'white'}}>
      <View style={styles.mainView}>
        <View style={styles.backButtonView}>
          <Pressable
            testID={work_order_test_ids.duplicate_wo_list_back}
            accessible={true}
            accessibilityLabel={work_order_test_ids.duplicate_wo_list_back}
            hitSlop={{
              top: scale(30),
              bottom: scale(30),
              left: scale(30),
              right: scale(30),
            }}
            onPress={() => {
              navigation.goBack();
            }}
            style={({ pressed }) => ({
              opacity: pressed ? 0.6 : 1,
            })}>
            <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
          </Pressable>
        </View>
        {!isConnected && <View ref={syncTourRef} collapsable={false}><CommonSyncIcon
          SyncErrorMsgModal={handleSyncPress}
        /></View>}   
        <View style={styles.headerView}>
          <Text
            style={styles.headerTextView(fontSize)}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {rt(Strings.CREATE_WO)}
          </Text>
        </View>
      </View>
      <View
        style={styles.borderLine}
      />

      <View style={{paddingHorizontal: scale(10), flexDirection: 'row', alignItems: 'center'}}>
        <Pressable
          ref={createNewTourRef}
          testID={work_order_test_ids.duplicate_wo_list_create_new}
          accessible={true}
          accessibilityLabel={work_order_test_ids.duplicate_wo_list_create_new}
          style={{alignItems: 'center', alignSelf: 'flex-start'}}
          onPress={() => {
            SubNavigation({
              to: 'CreateWorkOrderUi',
              params: {type: 'Add'},
              navigation: navigation,
            });
          }}>
          {({pressed}) => {
            // Filled like web's buttons (theme/themeColors buttonPaint): the
            // header colour, tertiary while pressed, with the contrast ink.
            const paint = buttonPaint(themeColors, pressed);
            return (
              <View
                style={[
                  styles.createBtnContainer,
                  {backgroundColor: paint.fill, borderColor: paint.fill},
                ]}>
                <Surface color={paint.fill}>
                  <View style={styles.createBtnInner}>
                    <Icon
                      name={'add'}
                      size={theme.iconSize.sm}
                      // color={Colors.black}
                      color={paint.text}
                    />

                    <View style={styles.wobtnWrap}>
                      <Text
                        style={[styles.wobtn(fontSize), {color: paint.text}]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}>
                        {rt(Strings.CREATENEWWO)}
                      </Text>
                    </View>
                  </View>
                </Surface>
              </View>
            );
          }}
        </Pressable>

        {/* OLD: Create Task button beside Create New Work Order. Removed: tasks are
            created from the "+" create menu (useCreateMenuItems, create_task).
        <Pressable
          style={{alignItems: 'center', alignSelf: 'flex-start'}}
          onPress={() => {
            SubNavigation({
              to: 'CreateTaskUi',
              params: {type: 'Add'},
              navigation: navigation,
            });
          }}>
          <View style={styles.createBtnContainer}>
            <View style={styles.createBtnInner}>
              <Icon
                name={'add'}
                size={theme.iconSize.sm}
                color={Colors.black}
              />

              <View>
                <Text style={styles.wobtn(fontSize)}>
                  Create Task
                </Text>
              </View>
            </View>
          </View>
        </Pressable> */}
      </View>

      {data?.length > 3 && (
        <View ref={searchTourRef} collapsable={false} style={{ width: '99%', marginTop: 8 }}>
          <Search
            onChangeText={text => searchFilterFunction(text)}
            placeholder={Strings.SEARCH}
            value={searchText}
            width={'98%'}
            height={SearchDimensions.HEIGHT2}
            borderWidth={1}
            borderColor={Colors.gray4}
            elevation={5}
            backgroundColor={Colors.white}
            inputStyle={styles.searchInputStyle}
            borderBottomWidth={4}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
          />
        </View>
      )}

      <View style={styles.descView}>
        <Text style={styles.descTextView(fontSize)}>{rt(Strings.DUPLICATEWODESC)}</Text>
      </View>

      {loading ? (
        <WorkOrderSkeleton />
      ) : (
        <FlatList
          style={styles.list}
          data={filteredWorkorders}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={true}
        />
      )}

      {duplicateModalStatus && (
        <DuplicateWoCreationModal
          handleDuplicateModal={handleDuplicateModal}
          duplicateModalStatus={duplicateModalStatus}
          cID={cID}
          navigation={navigation}
          route={route}
          customerId={custID}
          interfaceNo={interfaceNo}
          totalItem={selectedObj}
        />
      )}
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
      <Walkthrough
        tourId={CREATE_WORK_ORDER_TOUR_ID}
        steps={CREATE_WORK_ORDER_WALKTHROUGH_STEPS}
        ready={!loading}
      />
    </View>
  );
};

export default CreateWorkOrderScreen;

const styles = StyleSheet.create({
  // No fixed height or Android font padding, so the text centres in the box.
  searchInputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  backButtonView: {
    flex: 0.05,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    flexDirection: 'row',
  },
  mainView: {
    minHeight: 30,
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: scale(5),              // was: 5
  },
  headerView: {
    flex: 0.95,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  headerTextView: fontSize => ({
    fontSize: theme.fontSize.px19,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  }),
  createBtnContainer: {
    flexDirection: 'row',
    paddingHorizontal: scale(10),             // was: 10
    borderColor: 'gray',
    borderWidth: 1,
    borderRadius: moderateScale(8),           // was: 8
    justifyContent: 'center',
    alignItems: 'center',
  },
  createBtnInner: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    // Shrinks so the label fits the screen width at a large text size.
    flexShrink: 1,
  },
  wobtnWrap: {
    flexShrink: 1,
    minWidth: 0,
  },
  wobtn: fontSize => ({
    marginLeft: scale(4),                     // was: 4
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
  }),
  descView: {
    paddingHorizontal: scale(10),             // was: 10
    marginTop: scale(4),                      // was: 4
  },
  descTextView: fontSize => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.2,
    color: Colors.black,
  }),
  woViewcreate: orientation => ({
    width: '98%',        // tablet-aware width
    paddingVertical: scale(4),                // was: 5
    marginTop: scale(3),                      // was: 3
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(4),          // was: 10
    paddingRight: scale(5),                   // was: 5
  }),
  woNameText: fontSize => ({
    fontSize: theme.fontSize.px17,
    color: Colors.black2,
    letterSpacing: theme.letterSpacing.tight,
    marginLeft: scale(5),                     // was: 5
    fontFamily: theme.fontFamily.bold,
  }),
  woCustNameandstatusView: {
    paddingHorizontal: scale(5),              // was: 5
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  wocustNameView: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    marginLeft: scale(3),                     // was: 3
  },
  customerTextHeading: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    letterSpacing: theme.letterSpacing.tight,
    fontFamily: theme.fontFamily.medium,
  }),
  customerText: (fontSize, orientation) => ({
    fontSize: theme.fontSize.xs,
    color: Colors.black,
    marginTop: scale(2),                      // was: 2
    // Takes the rest of the row and ellipsizes, instead of a fixed share
    // that ran off the card once the label grew with the text size.
    flexShrink: 1,
    paddingHorizontal: scale(5),              // was: 5
    letterSpacing: theme.letterSpacing.tight,
    fontFamily: theme.fontFamily.medium,
  }),
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: scale(20),
  },
  centeredView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  borderLine: {
    width: '100%',
    height: 2,                         // was: 2
    backgroundColor: Colors.blue7,
    marginVertical: scale(5),                 // was: 5
  },
  innerView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
});
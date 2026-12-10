import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {theme, useThemeColors} from '../../theme';
import {
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import Search from '../workorder/search/Search';
import {getTechnicianAync} from '../../services/TechnicianService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import TechsUi from './TechsUi';
import {deleteWoAssignment} from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import ArrowIcon from '../../assets/Images/arrow.svg';
import SaveIcon from '../../assets/Images/save.svg';
import { useLoginDetailsStore } from '../../store/globalStore';
import {ActivityIndicator} from 'react-native-paper';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import CheckRing from '../../assets/Images/CheckRing.svg';
import { technicians_test_ids } from '../../utils/AutomationTestId';
import EmptyListView from '../../components/molecules/EmptyListView';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { ALL_TECHNICIANS_TOUR_ID, ALL_TECHNICIANS_WALKTHROUGH_STEPS } from './AllTechniciansWalkthrough';
import { useNodeText } from '../../Hooks/usePageNames';

const AllTechnicians = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const themeColors = useThemeColors();
  const insets = useSafeAreaInsets();
  // Sponsor's name for the technicians node (e.g. "Tech User"), else "Add Technician".
  const nt = useNodeText();
  const [loading, setLoading] = useState(false);
  const [technicianList, setTechnicianList] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [filteredTechnicianList, setFilteredTechnicianList] = useState([]);
  const [selectedTechs, setselectedTechs] = useState([]);
  const [unselectedTechs, setunselectedTechs] = useState([]);
  const [isTechniciansSaving, setIsTechniciansSaving] = useState(false);
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  let orientation = HandleModeChange();
  // Page tour: save, search and the first technician row.
  const saveTourRef = useWalkthroughTarget(ALL_TECHNICIANS_TOUR_ID, 'save');
  const searchTourRef = useWalkthroughTarget(ALL_TECHNICIANS_TOUR_ID, 'search');
  const techTourRef = useWalkthroughTarget(ALL_TECHNICIANS_TOUR_ID, 'tech');

  const getTechniciansList = useCallback(async () => {
    setLoading(true);
    const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    try {
      const network = await InternetConnectionCheck();
      let res = await getTechnicianAync();
      if (res.data) {
        res = res.data;
      }
      if (route?.params?.workOrderData?.technician_code === 0) {
        const sortedTechnicians = res.sort((a, b) =>
          a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
        );
        network ? setTechnicianList(sortedTechnicians) : setTechnicianList(res);
      } else {
        let filteredTechnicians1 = res.filter(item =>
          route?.params?.workOrderData?.technician_code?.includes(item?.technician_code),
        );
        filteredTechnicians1 = filteredTechnicians1.map(item => ({
          ...item,
          checked: true,
        }));
        setselectedTechs(filteredTechnicians1);

        let filteredTechnicians2 = res.filter(item => item?.technician_code !== techCode);
        filteredTechnicians2 = filteredTechnicians2.map(item => ({
          ...item,
          checked: false,
        }));

        let totalTechs = [...filteredTechnicians1, ...filteredTechnicians2];
        const sortedTechnicians = totalTechs.sort((a, b) =>
          a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
        );
        setTechnicianList(sortedTechnicians);
      }
    } finally {
      setLoading(false);
    }
  }, [route?.params?.workOrderData]);

  useEffect(() => {
    getTechniciansList();
  }, [getTechniciansList]);

  const singleSelect = route?.params?.singleSelect;

  const handleCustomerPress = (item, checked) => {
    if (singleSelect) {
      setTechnicianList(prevList =>
        prevList.map(tech => ({
          ...tech,
          checked: tech.technician_code === item.technician_code ? checked : false,
        })),
      );
      setselectedTechs(checked ? [item] : []);
      return;
    }

    setTechnicianList(prevList =>
      prevList.map(tech =>
        tech.technician_code === item.technician_code ? {...tech,checked} : tech,
      ),
    );

    if (checked) {
      setselectedTechs(prevTechs => {
      // Prevent duplicates
      if (!prevTechs.find(it => it?.technician_code === item?.technician_code)) {
        return [...prevTechs, item];
      }
      return prevTechs;
    });
  } else {
    // Remove from selectedTechs safely
    setselectedTechs(prevTechs => {
      const updatedTechs = prevTechs.filter(it => it?.technician_code !== item?.technician_code);

      if (route?.params?.workOrderData?.work_order_id !== 0) {
        const uncheckedObject = prevTechs.find(it => it?.technician_code === item?.technician_code);
        if (uncheckedObject) {
          setunselectedTechs(prevUnselected => [...prevUnselected, uncheckedObject]);
        }
      }
      return updatedTechs;
    });
  }
};

  const delTechnicianFromLocaldb = async uncheckedlist => {
    try {
      const deletePromises = uncheckedlist.map(item =>
        deleteWoAssignment(
          item?.technician_code,
          route?.params?.workOrderData?.work_order_id,
        ),
      );
      await Promise.all(deletePromises);
      return true;
    } catch {
      return false;
    }
  };

  const handleTechSave = async () => {
    if (selectedTechs.length === 0) {
      setShowMessage('Please select at least one technician.');
      setMessageModalVisible(true);
      return;
    }
    setIsTechniciansSaving(true)
    const removedTech = await delTechnicianFromLocaldb(unselectedTechs);
    if (removedTech === true) {
      await route.params.getTechFromStorage(selectedTechs);
      navigation.goBack();
    }
    setIsTechniciansSaving(false)
  };

  const filterTechnicians = text => {
    setSearchText(text);
  };

  useEffect(() => {
    if (searchText.length > 0) {
      setFilteredTechnicianList(
        technicianList.filter(item =>
          item?.name.toLowerCase().includes(searchText.toLowerCase()) ||
          item?.technician_code?.toString().toLowerCase().includes(searchText.toLowerCase()),
        ),
      );
    }
  }, [technicianList, searchText]);

  const uniqueTechnicians = (list) => {
  const seen = new Set();
  return list.filter(item => {
    if (seen.has(item?.technician_code)) return false;
    seen.add(item?.technician_code);
    return true;
  });
};

const handleGoBack = () => {
  navigation.goBack();
};

const dataToRender =
  searchText.length > 0
    ? uniqueTechnicians(filteredTechnicianList)
    : uniqueTechnicians(technicianList);

const closeMessageModal = () => setMessageModalVisible(false);

return (
  <View style={styles.safeView}>

    <View>
      <View style={styles.secondView(orientation)}>
        <View style={styles.iconView}>
          <Pressable
            testID={technicians_test_ids.all_technicians_back}
            accessible={true}
            accessibilityLabel={technicians_test_ids.all_technicians_back}
            onPress={handleGoBack}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
             style={({ pressed }) => [
            {
              opacity: pressed ? 0.5 : 1, // 👈 opacity effect
            },
          ]}>
            <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
          </Pressable>
        </View>
        <View style={styles.addcust(orientation)}>
          <Text style={styles.addcustText(fontSize)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{nt('workOrders.list.allTechnicians', 'Add Technician')}</Text>
        </View>
        <View style={{ width: '5%', alignItems: 'flex-end' }}>
          <Pressable
             ref={saveTourRef}
             testID={technicians_test_ids.all_technicians_save}
             accessible={true}
             accessibilityLabel={technicians_test_ids.all_technicians_save}
             onPress={handleTechSave}
             hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
              style={({ pressed }) => [
            {
              opacity: pressed ? 0.5 : 1, // 👈 opacity effect
            },
          ]}>
            {isTechniciansSaving ? (
              <ActivityIndicator size="small" color={Colors.blue7} />
            ) : (
              <SaveIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
            )}
            
          </Pressable>
        </View>
      </View>

      {/* Divider */}
      <View style={{ width: '100%', height: 2, backgroundColor: Colors.blue7 }} />

      {/* Search Bar */}
      {technicianList?.length > 0 && (
        <View ref={searchTourRef} collapsable={false} style={{ marginTop: 10, backgroundColor: Colors.white }}>
          <Search
            onChangeText={filterTechnicians}
            placeholder={Strings.SEARCHCUSTOMER}
            placeholderTextColor={Colors.black3}
            width={'98%'}
            height={SearchDimensions.HEIGHT}
            borderWidth={1}
            borderColor={Colors.gray4}
            elevation={5}
            backgroundColor={Colors.white}
            inputStyle={{
              fontFamily: theme.fontFamily.medium,
              fontSize: theme.fontSize.md,
              height: 42,
              marginTop: 2,
            }}
            borderBottomWidth={4}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
            iconColor={themeColors.bodyText}
          />
        </View>
      )}
    </View>

    <FlatList
      data={dataToRender}
      keyExtractor={item => item?.technician_id?.toString()}
      renderItem={({ item, index }) => (
        <View
          key={item?.technician_id}
          ref={index === 0 ? techTourRef : undefined}
          collapsable={false}
          style={styles.main}>
          <TechsUi it={item} handlerClick={handleCustomerPress} />
        </View>
      )}
      ListEmptyComponent={
        loading ? (
          <WorkOrderSkeleton />
        ) : (
          searchText.length > 0 && (
            <EmptyListView message={Strings.NO_RESULTS_FOUND_CAP}  />
          )
        )
      }
      contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
    />

    {messageModalVisible && (
      <ShowMessageModal
        handleMessageModal={closeMessageModal}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
        multipleActions={false}
        primaryResponseButton={Strings.BTNPOSITIVE}
        primaryButtonIcon={CheckRing}
      />
    )}

    <Walkthrough
      tourId={ALL_TECHNICIANS_TOUR_ID}
      steps={ALL_TECHNICIANS_WALKTHROUGH_STEPS}
      ready={!loading}
    />
  </View>
);

};

export default AllTechnicians;

const styles = StyleSheet.create({
  safeView: {flex: 1, backgroundColor: 'white'},
  secondView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    paddingHorizontal: 5,
    paddingVertical: 4,
  }),
  iconView: {width: '5%'},
  addcust: orientation => ({
    width: '90%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  }),
  addcustText: fontSize => ({
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  }),
  main: {
    paddingHorizontal: 13,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
});

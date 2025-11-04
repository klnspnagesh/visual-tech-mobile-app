import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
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
import { getUserFromStorageAsync } from '../../services/LocalStorage';

const AllTechnicians = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const insets = useSafeAreaInsets(); // ✅ safe padding
  const [loading, setLoading] = React.useState(false);
  const [technicianList, setTechnicianList] = React.useState([]);
  const [searchText, setSearchText] = React.useState('');
  const [filteredTechnicianList, setFilteredTechnicianList] = React.useState([]);
  const [selectedTechs, setselectedTechs] = React.useState([]);
  const [unselectedTechs, setunselectedTechs] = React.useState([]);
  let orientation = HandleModeChange();

  const getTechniciansList = React.useCallback(async () => {
    setLoading(true);
    const techCode = await getUserFromStorageAsync(Strings.TECH_ID);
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

  React.useEffect(() => {
    getTechniciansList();
  }, [getTechniciansList]);

  const handleCustomerPress = (item, checked) => {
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
    const removedTech = await delTechnicianFromLocaldb(unselectedTechs);
    if (removedTech === true) {
      route.params.getTechFromStorage(selectedTechs);
      navigation.goBack();
    }
  };

  const filterTechnicians = text => {
    setSearchText(text);
    const filteredList = technicianList.filter(item =>
      item?.name.toLowerCase().includes(text.toLowerCase()),
    );
    setFilteredTechnicianList(filteredList);
  };

  const uniqueTechnicians = (list) => {
  const seen = new Set();
  return list.filter(item => {
    if (seen.has(item?.technician_code)) return false;
    seen.add(item?.technician_code);
    return true;
  });
};

const dataToRender =
  searchText.length > 0
    ? uniqueTechnicians(filteredTechnicianList)
    : uniqueTechnicians(technicianList);

return (
  <SafeAreaView style={styles.safeView}>
    {/* ✅ Header + Search outside FlatList */}
    <View>
      {/* Header Bar */}
      <View style={styles.secondView(orientation)}>
        <View style={styles.iconView}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowIcon width={28} height={28} />
          </TouchableOpacity>
        </View>
        <View style={styles.addcust(orientation)}>
          <Text style={styles.addcustText(fontSize)}>Add Technician</Text>
        </View>
        <View style={{ width: '5%', alignItems: 'flex-end' }}>
          <TouchableOpacity onPress={handleTechSave}>
            <SaveIcon width={26} height={26} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Divider */}
      <View style={{ width: '100%', height: 2, backgroundColor: Colors.blue7 }} />

      {/* Search Bar */}
      {technicianList?.length > 0 && (
        <View style={{ marginTop: 10, backgroundColor: Colors.white }}>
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
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
              fontSize: 15,
              height: 42,
              marginTop: 2,
            }}
            borderBottomWidth={4}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
            iconColor={Colors.iconColor}
          />
        </View>
      )}
    </View>

    {/* ✅ List only renders technicians */}
    <FlatList
      data={dataToRender}
      keyExtractor={item => item?.technician_id.toString()}
      renderItem={({ item }) => (
        <View key={item?.technician_id} style={styles.main}>
          <TechsUi it={item} handlerClick={handleCustomerPress} />
        </View>
      )}
      ListEmptyComponent={
        loading ? (
          <WorkOrderSkeleton />
        ) : (
          searchText.length > 0 && (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText(fontSize)}>No Results Found</Text>
            </View>
          )
        )
      }
      contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
    />
  </SafeAreaView>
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
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  main: {
    paddingHorizontal: 13,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  noResultsContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
});

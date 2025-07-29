import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  FlatList,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';

import Colors from '../../utils/Colors';
import Search from '../workorder/search/Search';
import {getTechnicianAync} from '../../services/TechnicianService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {Varaitions} from '../../utils/constants';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import TechsUi from './TechsUi';
import {deleteWoAssignment} from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import ArrowIcon from '../../assets/Images/arrow.svg';
import SaveIcon from '../../assets/Images/save.svg';

const AllTechnicians = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [technicianList, setTechnicianList] = React.useState([]);
  const [searchText, setSearchText] = React.useState('');
  const [filteredTechnicianList, setFilteredTechnicianList] = React.useState(
    [],
  );

  const [selectedTechs, setselectedTechs] = React.useState([]);
  const [unselectedTechs, setunselectedTechs] = React.useState([]);

  // const getTechniciansList = React.useCallback(async () => {
  //   setLoading(true);
  //   const techCode = await getUserFromStorageAsync(Strings.TECH_ID);
  //   try {
  //     const network = await InternetConnectionCheck();
  //     let res = await getTechnicianAync();

  //     if (res.data) {
  //       res = res.data;
  //     }

  //     if (techCode === 0) {
  //       const sortedTechnicians = res.sort((a, b) =>
  //         a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  //       );

  //       network ? setTechnicianList(sortedTechnicians) : setTechnicianList(res);
  //     } else {
  //       let filteredTechnicians1 = res.filter(item => item.id === techCode);

  //       filteredTechnicians1 = filteredTechnicians1.map(item => ({
  //         ...item,
  //         checked: true,
  //       }));

  //       setselectedTechs(filteredTechnicians1);

  //       let filteredTechnicians2 = res.filter(item => item.id !== techCode);

  //       filteredTechnicians2 = filteredTechnicians2.map(item => ({
  //         ...item,
  //         checked: false,
  //       }));

  //       let totalTechs = [...filteredTechnicians1, ...filteredTechnicians2];

  //       const sortedTechnicians = totalTechs.sort((a, b) =>
  //         a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  //       );
  //       network
  //         ? setTechnicianList(sortedTechnicians)
  //         : setTechnicianList(sortedTechnicians);
  //     }
  //   } catch (error) {
  //     console.error('Error fetching technicians:', error);
  //     // Handle error fetching technicians
  //   } finally {
  //     setLoading(false);
  //   }
  // }, [setLoading, setTechnicianList]);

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
          route?.params?.workOrderData?.technician_code?.includes(item?.id),
        );

        filteredTechnicians1 = filteredTechnicians1.map(item => ({
          ...item,
          checked: true,
        }));

        setselectedTechs(filteredTechnicians1);

        let filteredTechnicians2 = res.filter(item => item.id !== techCode);

        filteredTechnicians2 = filteredTechnicians2.map(item => ({
          ...item,
          checked: false,
        }));

        let totalTechs = [...filteredTechnicians1, ...filteredTechnicians2];

        const sortedTechnicians = totalTechs.sort((a, b) =>
          a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
        );
        network
          ? setTechnicianList(sortedTechnicians)
          : setTechnicianList(sortedTechnicians);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  }, [setLoading, setTechnicianList]);
  let orientation = HandleModeChange();

  React.useEffect(() => {
    getTechniciansList();
  }, [getTechniciansList]);

  const handleCustomerPress = async (item, checked) => {
    setTechnicianList(prevList =>
      prevList.map(tech =>
        tech.id === item.id ? {...tech, checked: checked} : tech,
      ),
    );
    if (checked) {
      // If checked, add the technician to the selected list
      setselectedTechs(prevTechs => [...prevTechs, item]);
    } else {
      if (route?.params?.workOrderData?.work_order_id !== 0) {
        let uncheckedObject = selectedTechs.find(it => it.id === item.id);
        if (uncheckedObject) {
          setunselectedTechs(prevUnselected => [
            ...prevUnselected,
            uncheckedObject,
          ]);
        }
      }
      const updatedTechs = selectedTechs.filter(it => it.id !== item.id);

      setselectedTechs(updatedTechs);
    }
  };

  const delTechnicianFromLocaldb = async uncheckedlist => {
    try {
      const deletePromises = uncheckedlist.map(item =>
        deleteWoAssignment(
          item.id,
          route?.params?.workOrderData?.work_order_id,
        ),
      );
      await Promise.all(deletePromises);
      return true;
    } catch (error) {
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
      item.name.toLowerCase().includes(text.toLowerCase()),
    );
    setFilteredTechnicianList(filteredList);
  };

  const avatariconSizeValue = increaseIconSize(28, iconSize);
  return (
    <SafeAreaView style={styles.safeView}>
      <View>
        <View style={styles.secondView(orientation)}>
          <View style={styles.iconView}>
            <TouchableOpacity
              onPress={() => {
                navigation.goBack();
              }}>
              <ArrowIcon
                width={avatariconSizeValue}
                height={avatariconSizeValue}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.addcust(orientation)}>
            <Text style={styles.addcustText(fontSize)}>Add Technician</Text>
          </View>

          <View style={styles.SaveIconView}>
            <TouchableOpacity onPress={handleTechSave}>
              <SaveIcon
                width={avatariconSizeValue}
                height={avatariconSizeValue}
              />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.lineColor} />
        {technicianList?.length > 0 && (
          <View style={{marginTop: 6}}>
            <Search
              onChangeText={filterTechnicians}
              placeholder={Strings.SEARCHCUSTOMER}
              placeholderTextColor={Colors.detailsSearch}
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
        <ScrollView>
          {loading ? (
            <View>
              <WorkOrderSkeleton />
            </View>
          ) : searchText.length > 0 && filteredTechnicianList.length === 0 ? (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText(fontSize)}>
                No Results Found
              </Text>
            </View>
          ) : (
            <FlatList
              data={
                searchText.length > 0 ? filteredTechnicianList : technicianList
              }
              keyExtractor={item => item.id}
              renderItem={({item}) => (
                <View key={item.id} style={styles.main}>
                  <TechsUi it={item} handlerClick={handleCustomerPress} />
                </View>
              )}
            />
          )}
          <View style={{marginBottom: 100}}></View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default AllTechnicians;

const styles = StyleSheet.create({
  safeView: {flex: 1, backgroundColor: Colors.white},
  secondView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    paddingHorizontal: 5,
    paddingVertical: 4,
  }),
  iconView: {width: '5%'},
  addcust: orientation => ({
    width: '90%',
    marginTop: 1,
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
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  }),
  SaveIconView: {
    width: '5%',
    alignItems: 'flex-end',
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
  lineColor: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
  },
});

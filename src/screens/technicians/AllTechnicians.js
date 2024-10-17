import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Loader from '../../utils/Loader';

import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import Colors from '../../utils/Colors';
import Search from '../workorder/search/Search';
import {getTechnicianAync} from '../../services/TechnicianService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import TechsUi from './TechsUi';
import {deleteWoAssignment} from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';

const EMAIL_ICON = require('../../assets/Images/Backimg.png');
const SAVE = require('../../assets/Images/saveLarge.png');

const AllTechnicians = ({route, navigation}) => {
  console.log(route, 'linejshd');
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [technicianList, setTechnicianList] = React.useState([]);
  const [searchText, setSearchText] = React.useState('');
  const [filteredTechnicianList, setFilteredTechnicianList] = React.useState(
    [],
  );
  const [checked, setChecked] = React.useState(false); // State to track checkbox
  const [selectedTechs, setselectedTechs] = React.useState([]);
  const [unselectedTechs, setunselectedTechs] = React.useState([]);
  const handleCheckboxPress = () => {
    setChecked(!checked); // Toggle checkbox state
  };

  // const getTechniciansList = React.useCallback(async () => {
  //   setLoading(true);
  //   try {
  //     const network = await InternetConnectionCheck();
  //     const res = await getTechnicianAync();
  //     network ? setTechnicianList(res.data) : setTechnicianList(res);
  //   } catch (error) {}
  //   setLoading(false);
  // }, []);
  const getTechniciansList = React.useCallback(async () => {
    setLoading(true);
    try {
      const network = await InternetConnectionCheck();
      let res = await getTechnicianAync();
      console.log(res, route, 'lskdjf');
      // Extract the data from the response if needed
      if (res.data) {
        res = res.data;
      }
      if (route?.params?.workOrderData?.technician_code === 0) {
        // Sort the technicians alphabetically by name
        const sortedTechnicians = res.sort((a, b) =>
          a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
        );

        // Set the technician list based on network status
        network ? setTechnicianList(sortedTechnicians) : setTechnicianList(res);
      } else {
        let filteredTechnicians1 = res.filter(item =>
          route?.params?.workOrderData?.technician_code?.includes(item?.id),
        );

        // Add `checked: true` to matched items
        filteredTechnicians1 = filteredTechnicians1.map(item => ({
          ...item,
          checked: true,
        }));
        setselectedTechs(filteredTechnicians1);
        let filteredTechnicians2 = res.filter(
          item =>
            !route?.params?.workOrderData?.technician_code?.includes(item?.id),
        );
        filteredTechnicians2 = filteredTechnicians2.map(item => ({
          ...item,
          checked: false,
        }));
        console.log(
          filteredTechnicians1,
          'technomdlsfbhlskjfbSDKJvfLSKJD',
          filteredTechnicians2,
        );

        let totalTechs = [...filteredTechnicians1, ...filteredTechnicians2];
        const sortedTechnicians = totalTechs.sort((a, b) =>
          a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
        );
        network ? setTechnicianList(sortedTechnicians) : setTechnicianList(res);
      }
    } catch (error) {
      console.error('Error fetching technicians:', error);
      // Handle error fetching technicians
    } finally {
      setLoading(false);
    }
  }, [setLoading, setTechnicianList]);

  let orientation = HandleModeChange();

  React.useEffect(() => {
    getTechniciansList();
  }, [getTechniciansList]);

  // const handleCustomerPress = async (item, checked) => {
  //   console.log(item, 'asdasasdas', checked);
  //   if (checked === true) {
  //     setselectedTechs(tempArr => [...tempArr, item]);
  //   } else {
  //     console.log(item.id, 'linejhjkhkh');
  //     let uncheckedObject = selectedTechs.find(it => it.id === item.id);
  //     const delassignment = await deleteWoAssignment(item.id);
  //     console.log(delassignment, 'skdhfksjgd');
  //     console.log(
  //       selectedTechs,
  //       'linedelete',
  //       uncheckedObject,
  //       selectedTechs.some(tech => tech.id === uncheckedObject.id),
  //     );
  //     if (selectedTechs.some(tech => tech.id === uncheckedObject.id)) {
  //       unselectedTechs.push(uncheckedObject);
  //     }

  //     const updatedTechs = selectedTechs.filter(it => it.id !== item.id);
  //     //  setunselectedTechs(tempArr => [...tempArr, item]);
  //     console.log(updatedTechs, 'Filtered List', unselectedTechs);
  //     setselectedTechs(updatedTechs);
  //   }
  //   // console.log(item, 'lineijdhjh');
  //   // route.params.getTechFromStorage(item);
  //   // navigation.goBack();
  // };

  const handleCustomerPress = async (item, checked) => {
    console.log(item, 'Item pressed', checked);

    if (checked) {
      // If checked, add the technician to the selected list
      setselectedTechs(prevTechs => [...prevTechs, item]);
    } else {
      console.log(item.id, 'Technician unchecked');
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
      console.log(updatedTechs, 'Filtered List after unchecking');
      setselectedTechs(updatedTechs);
    }
  };

  const delTechnicianFromLocaldb = async uncheckedlist => {
    console.log(uncheckedlist, 'LINEIU6876');
    try {
      const deletePromises = uncheckedlist.map(item =>
        deleteWoAssignment(
          item.id,
          route?.params?.workOrderData?.work_order_id,
        ),
      );
      console.log('LINE202', deletePromises);
      await Promise.all(deletePromises);
      console.log('All deletions successful');
      return true;
    } catch (error) {
      console.error('Error deleting assignment:', error);
      return false;
    }
  };

  const handleTechSave = async () => {
    console.log(selectedTechs, 'linedasdasijdhjh', unselectedTechs);
    const removedTech = await delTechnicianFromLocaldb(unselectedTechs);
    console.log(removedTech, 'LINE225555');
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

  return (
    console.log(selectedTechs, 'newselection'),
    (
      <SafeAreaView style={styles.safeView}>
        <View>
          <View style={styles.secondView(orientation)}>
            <View style={styles.iconView}>
              <TouchableOpacity
                onPress={() => {
                  navigation.goBack();
                }}>
                <Image
                  source={EMAIL_ICON}
                  style={{
                    height: increaseIconSize(IconSizes.LARGE, iconSize),
                    width: increaseIconSize(IconSizes.LARGE, iconSize),
                    marginTop: 3,
                  }}
                />
              </TouchableOpacity>
            </View>
            <View style={styles.addcust(orientation)}>
              <Text style={styles.addcustText(fontSize)}>Add Technician</Text>
            </View>

            <View>
              <TouchableOpacity onPress={handleTechSave}>
                <Image
                  source={SAVE}
                  style={{
                    height: increaseIconSize(IconSizes.LARGE, iconSize),
                    width: increaseIconSize(IconSizes.LARGE, iconSize),
                    marginTop: 3,
                    // marginRight: 10,
                  }}
                />
              </TouchableOpacity>
            </View>
          </View>
          <View
            style={{
              width: '100%',
              height: 2,
              backgroundColor: Colors.blue7,
              // marginVertical: 5,
            }}
          />
          {/* <View style={styles.borderLine} /> */}
          <View>
            <Search
              onChangeText={filterTechnicians}
              placeholder={Strings.SEARCHCUSTOMER}
              placeholderTextColor={Colors.detailsSearch}
              width={'95%'}
              height={SearchDimensions.HEIGHT}
              backgroundColor={Colors.searchbgColor}
              inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
              borderBottomWidth={2}
              borderBottomColor={Colors.shadowColor}
              isIconVisible={true}
              iconColor={Colors.iconColor}
            />
          </View>
          <ScrollView style={{marginTop: 10}}>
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
              (searchText.length > 0 ? filteredTechnicianList : technicianList)
                .sort((a, b) => {
                  return a.checked === b.checked ? 0 : a.checked ? -1 : 1;
                })
                .map(
                  item =>
                    item.name && (
                      <View key={item.field_id} style={styles.main}>
                        <TechsUi
                          key={item.field_id}
                          it={item}
                          // item={it}
                          handlerClick={handleCustomerPress}
                          // handlerLongClick={handlerLongClick}
                          // isEquipmentTag={true}
                        />
                      </View>
                    ),
                )
            )}
            <View style={{marginBottom: 100}}></View>
          </ScrollView>
        </View>
      </SafeAreaView>
    )
  );
};

export default AllTechnicians;

const styles = StyleSheet.create({
  safeView: {flex: 1},
  secondView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width: orientation === Varaitions.LANDSCAPE ? WINDOWHEIGHT : WINDOWWIDTH,
    paddingHorizontal: 10,
    paddingVertical: 4,
  }),
  iconView: {width: (WINDOWWIDTH * 5) / 100},
  addcust: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 95) / 100
        : (WINDOWWIDTH * 85) / 100,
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
  borderLine: {borderWidth: 0.7, borderColor: Colors.black},
  main: {
    paddingHorizontal: 13,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
  second: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  imageText: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  nameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    paddingHorizontal: 10,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  imageline: iconSize => ({
    width: increaseIconSize(40, iconSize),
    height: increaseIconSize(40, iconSize),
  }),
  loaderView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  noResultsText: fontSize => ({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  }),
  noResultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
});

import React, {useCallback, useEffect, useState} from 'react';
import {TouchableOpacity, View, Text, Image, ScrollView} from 'react-native';
import Workorderstyles from '../workorder/WorkorderStyles';
import WorkorderList from '../workorder/WorkorderList';
import Search from './Search';
import {workorderListAsync} from '../../../services/AuthService';
import StatusOptionModal from '../modals/statusoptionmodal/StatusOptionModal';
import Loader from '../../../utils/Loader';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  SearchDimensions,
  increaseFontSize,
} from '../../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import {TagSearchStyles} from './TagSearchStyles';
import {getStatusColor} from '../../../utils/StatusColors';
import CustomText from '../../../components/atoms/CustomText';
import db from '../../../sqlDatabase/SqliteMainDb';
import {WINDOWWIDTH} from '../../../utils/constants';
import {postTagsAsync} from '../../../services/TagService';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useFontSize} from '../../../components/FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
const FilterMain = '../../../assets/Images/Calender.png';
const BackArrow = '../../../assets/Images/BackArrow.png';

const TagSearch = ({navigation, route}) => {
  const {fontSize, iconSize} = useFontSize();
  const {jobStatus, action, isSearch} = route?.params;
  const [prevStatus, setPrevStatus] = React.useState(jobStatus);
  const getColor = () => (action ? Colors.gray10 : getStatusColor(prevStatus));

  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [workorderFullData, setworkorderFullData] = useState([]);
  const [searchResults, setsearchResults] = useState([]);
  const [statusModal, setStausModal] = useState(false);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');

  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = date => {
    setSelectedDate(date.toLocaleDateString());
    hideDatePicker();
  };

  let orientation = HandleModeChange();
  // const searchFilterFunction = text => {
  //   const lowercaseText = text.toLowerCase();
  //   const searchResults = text
  //     ? [...woListforFilter].filter(item =>
  //         item?.tag_data?.toLowerCase().includes(lowercaseText),
  //       )
  //     : woListforFilter;
  //   const filteredData = workorderFullData?.filter(it => {
  //     return workOrderList?.some(
  //       item => item.work_order_id === it.work_order_id,
  //     );
  //   });

  //   const matchedWorkOrders = {};

  //   filteredData?.forEach(filteredItem => {
  //     const matchedTags = workOrderList.filter(
  //       tagItem => tagItem.work_order_id === filteredItem.work_order_id,
  //     );
  //     if (matchedTags.length > 0) {
  //       if (!matchedWorkOrders[filteredItem.work_order_id]) {
  //         matchedWorkOrders[filteredItem.work_order_id] = {tags: []};
  //       }
  //       matchedWorkOrders[filteredItem.work_order_id].tags.push(...matchedTags);
  //     }
  //   });

  //   setWorkOrderList(searchResults);
  //   setSearch(text);
  // };

  // const getWorkOrdersList = useCallback(async () => {
  //   setLoading(true);
  //   const user = await getUserFromStorageAsync(Strings.EMPID);
  //   const res = await workorderListAsync(user);

  //   const workorderArr = res?.data?.find(
  //     it => it.tableName === 'work_order',
  //   )?.objects;
  //   setworkorderFullData(workorderArr);
  //   const tagArr = res?.data?.find(it => it.tableName === 'tag')?.objects;

  //   setWorkOrderList(tagArr);
  //   setWoListforFilter(tagArr);
  //   setLoading(false);
  // }, []);

  function separateIdsFromTags(tags) {
    const ids = tags.reduce(
      (acc, tag) => {
        acc.workorder_workflow_ids.includes(tag.workorder_workflow_id) ||
          acc.workorder_workflow_ids.push(tag.workorder_workflow_id);
        acc.work_order_ids.includes(tag.work_order_id) ||
          acc.work_order_ids.push(tag.work_order_id);
        acc.equipment_ids.includes(tag.equipment_id) ||
          acc.equipment_ids.push(tag.equipment_id);
        return acc;
      },
      {
        workorder_workflow_ids: [],
        work_order_ids: [],
        equipment_ids: [],
      },
    );

    return ids;
  }

  // const searchTagsByData = async letters => {
  //   setSearch(letters);
  //   return new Promise((resolve, reject) => {
  //     db.transaction(tx => {
  //       tx.executeSql(
  //         // SQL query to retrieve rows from 'tag' table based on tag_data
  //         'SELECT * FROM tag WHERE tag_data LIKE ?',
  //         [`%${letters}%`],
  //         (_, resultSet) => {
  //           // Extracting raw data from the result set
  //           const tags = resultSet.rows.raw();

  //           const idreturns = separateIdsFromTags(tags);

  //           console.table(idreturns, 'outputkjdsf');
  //           // Resolving with the retrieved tags

  //           resolve(tags);
  //         },
  //         (_, error) => reject(error),
  //       );
  //     });
  //   });
  // };

  const getTags = React.useCallback(async textSearch => {
    setSearch(textSearch);
    setLoading(true);
    if (textSearch.length > 3) {
      try {
        // const network = await InternetConnectionCheck();
        const res = await postTagsAsync(textSearch);

        setsearchResults(res?.data);
        // network ? setTechnicianList(res.data) : setTechnicianList(res);
      } catch (error) {}
    } else {
      setsearchResults();
    }
    setLoading(false);
  }, []);

  // useEffect(() => {
  //   setSearch('');
  //   // setPrevStatus(prevStatus);
  //   getTags(search);
  // }, [getTags, search]);

  return (
    <SafeAreaView style={Workorderstyles.mainView}>
      <View style={TagSearchStyles.searchHeaderView}>
        <View style={TagSearchStyles.imgView}>
          <TouchableOpacity
            onPress={() => {
              navigation.goBack();
            }}>
            <Image
              source={require(BackArrow)}
              style={TagSearchStyles.img(iconSize)}
            />
          </TouchableOpacity>

          <Text style={TagSearchStyles.text(fontSize)}>
            {Strings.TAGSEARCH}
          </Text>
          <View style={[TagSearchStyles.imgView2]}>
            <View
              style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
              <TouchableOpacity onPress={showDatePicker}>
                <Image
                  style={TagSearchStyles.img2(iconSize)}
                  source={require(FilterMain)}
                  color={Colors.shadow}
                />
              </TouchableOpacity>
              <DateTimePickerModal
                isVisible={isDatePickerVisible}
                mode="date"
                onConfirm={handleConfirm}
                onCancel={hideDatePicker}
              />
            </View>
          </View>
        </View>
        <View style={TagSearchStyles.borderLine(orientation)} />
      </View>
      <Search
        onChangeText={text => getTags(text)}
        // onBlur={() => getTags(search)}
        placeholder={'Enter Search'}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
        isSearch={'GLOBAL_SEARCH'}
      />
      {search ? (
        loading === false ? (
          <ScrollView style={{backgroundColor: 'white'}}>
            <View
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                marginTop: 10,
              }}>
              <View>
                {/* <ScrollView style={{flex: 1}}> */}
                <View style={{flex: 1}}>
                  {searchResults?.workorders?.map((it, index) => (
                    <View
                      key={index} // Add a key prop to avoid warning
                      style={{
                        height: 'auto',
                        width: (WINDOWWIDTH * 90) / 100,
                        borderWidth: 1,
                        borderColor: 'gray',
                        marginTop: 10,
                        paddingHorizontal: 10,
                        borderRadius: 5,
                      }}>
                      <View style={{flexDirection: 'row'}}>
                        <Image
                          source={require('../../../assets/Images/filerromdoc.png')}
                          style={TagSearchStyles.img(iconSize)}
                        />

                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SEMIMEDIUM,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            marginTop: 5,
                            color: 'black',
                          }}>
                          Work Order Name # {it?.work_order_id}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPRO,
                          marginTop: 3,
                          color: 'black',
                        }}>
                        Customer Id :{it?.customer_id}
                      </Text>
                      <Text
                        style={{
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPRO,
                          marginTop: 3,
                          color: 'black',
                        }}>
                        Note : {it?.note}
                      </Text>
                    </View>
                  ))}
                </View>
                {/* </ScrollView> */}

                {/* <ScrollView style={{flex: 1}}> */}
                <View style={{flex: 1}}>
                  {searchResults?.equipments?.map((eqpt, index) => (
                    <View
                      key={index} // Add a key prop to avoid warning
                      style={{
                        height: 'auto',
                        width: (WINDOWWIDTH * 90) / 100,
                        borderWidth: 1,
                        borderColor: 'gray',
                        marginTop: 10,
                        paddingHorizontal: 10,
                        borderRadius: 5,
                      }}>
                      <View style={{flexDirection: 'row'}}>
                        <Image
                          source={require('../../../assets/Images/inkedEqpt.png')}
                          style={{marginTop: 4}}
                        />

                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SEMIMEDIUM,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            marginTop: 5,
                            color: 'black',
                          }}>
                          Equipment # :{eqpt?.manufacturer_id}
                        </Text>
                      </View>
                      <View
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        <View>
                          <Text
                            style={{
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              fontFamily: FontsFamily.SOFIAPRO,
                              marginTop: 3,
                              color: 'black',
                            }}>
                            Modal #: {eqpt?.model_number}
                          </Text>
                        </View>
                        <View>
                          <Text
                            style={{
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              fontFamily: FontsFamily.SOFIAPRO,
                              marginTop: 3,
                              color: 'black',
                            }}>
                            Serial #:{eqpt?.serial_number}
                          </Text>
                        </View>
                      </View>
                      <View>
                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SMALL,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPRO,
                            marginTop: 3,
                            color: 'black',
                          }}>
                          Note:{eqpt?.note}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                <View style={{flex: 1}}>
                  {searchResults?.workflow?.map((woflow, index) => (
                    <View
                      key={index} // Add a key prop to avoid warning
                      style={{
                        height: 'auto',
                        width: (WINDOWWIDTH * 90) / 100,
                        borderWidth: 1,
                        borderColor: 'gray',
                        marginTop: 10,
                        paddingHorizontal: 10,
                        borderRadius: 5,
                      }}>
                      <View style={{flexDirection: 'row'}}>
                        <Image
                          source={require('../../../assets/Images/focusWrench.png')}
                          style={{marginTop: 4}}
                        />

                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SEMIMEDIUM,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            marginTop: 5,
                            marginLeft: 5,
                            color: 'black',
                          }}>
                          {woflow?.name}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPRO,
                          marginTop: 3,
                          color: 'black',
                        }}>
                        Description :
                      </Text>
                      <Text
                        style={{
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPRO,
                          marginTop: 3,
                          color: 'black',
                        }}>
                        Note :
                      </Text>
                    </View>
                  ))}
                </View>
                {/* </ScrollView> */}
              </View>
            </View>
          </ScrollView>
        ) : (
          // <WorkorderList
          //   workorderList={workOrderList}
          //   params={route.params}
          //   navigation={navigation}
          // />
          <Loader />
        )
      ) : (
        <View style={TagSearchStyles.searchIsEmptyView}>
          <CustomText
            txtStyle={TagSearchStyles.tagSearchMsg(fontSize)}
            text={Strings.TAGSEARCHEMPTYMSG}
          />
        </View>
      )}
    </SafeAreaView>
  );
};

export default TagSearch;

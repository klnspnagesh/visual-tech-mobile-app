import React from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {getWorkorderListsasync} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {SafeAreaView} from 'react-native-safe-area-context';
import WoList from './WoList';
import Loader from '../../utils/Loader';
import WorkorderStyles from './WorkorderStyles';
import CustomText from '../../components/atoms/CustomText';

const Workorder = ({navigation, route}) => {
  const [workOrderList, setworkOrderList] = React.useState(true);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const user = await getUserFromStorageAsync('EmpID');
        const res = await getWorkorderListsasync(user);
        setworkOrderList(res.WorkOrderList);
        setLoading(false);
      } catch (error) {}
    })();
  }, []);

  return (
    <SafeAreaView style={WorkorderStyles.mainView}>
      {loading === false ? (
        <View style={WorkorderStyles.subView}>
          {workOrderList.length > 0 ? (
            <View>
              <View style={WorkorderStyles.header3Views}>
                <TouchableOpacity>
                  <View style={WorkorderStyles.wonmberView}>
                    <CustomText txtStyle={WorkorderStyles.woDateStatusText}
                      text="WO Number"
                    />
                    <Icon
                      name="options"
                      size={18}
                      color={'#3A3D41'}
                      style={WorkorderStyles.calenderFiltericonStyle}
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity>
                  <View style={WorkorderStyles.dateView}>
                    <CustomText txtStyle={WorkorderStyles.woDateStatusText} text="Date"/>
                    <Icon
                      name="calendar"
                      size={18}
                      color={'#3A3D41'}
                      style={WorkorderStyles.calenderFiltericonStyle}
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity>
                  <View style={WorkorderStyles.statusView}>
                    <CustomText txtStyle={WorkorderStyles.woDateStatusText} text="Status" />
                    <Icon
                      name="options"
                      size={18}
                      color={'#3A3D41'}
                      style={WorkorderStyles.calenderFiltericonStyle}
                    />
                  </View>
                </TouchableOpacity>
              </View>

              <View style={WorkorderStyles.searchMainView}>
                <View style={WorkorderStyles.SearchView}>
                  <View style={WorkorderStyles.SearchInsideView}>
                    <Icon name="search" size={18} color={'#3A3D41'} />
                    <TextInput
                      style={WorkorderStyles.searchTxtInptView}
                      placeholder="Search "
                    />
                  </View>
                </View>
              </View>

              <FlatList
                data={workOrderList}
                keyExtractor={item => item.id}
                initialNumToRender={workOrderList.length}
                renderItem={({item}) => (
                  <WoList
                    item={item}
                    params={route.params}
                    navigation={navigation}
                  />
                )}
              />
            </View>
          ) : (
            <View style={WorkorderStyles.noWoView}>
              <CustomText txtStyle={WorkorderStyles.noWoTxt}
                text="There are no Work orders to display"/>
            </View>
          )}
        </View>
      ) : (
        <Loader />
      )}
    </SafeAreaView>
  );
};

export default Workorder;

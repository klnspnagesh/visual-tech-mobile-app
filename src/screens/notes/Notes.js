import React, {useEffect} from 'react';
import {View, FlatList, Text, TouchableOpacity} from 'react-native';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import NotesStyles from '../notes/notesStyles';
import NotesItem from '../workorderdetails/NotesItem';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import {IconSizes} from '../../utils/Values';
import {Status} from '../../utils/constants';

const Notes = ({route, navigation}) => {
  const {sono, custNo} = route.params;
  const [WoData, setWoData] = React.useState(null);

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setWoData(res);
  }, [sono, custNo]);

  const getColor = () => {
    const jobStatus = route?.params?.jobStatus;

    if (jobStatus === Status.TO_DO) {
      return Colors.blue7;
    } else if (jobStatus === Status.COMPLETED) {
      return Colors.cmptdStatustxt;
    } else if (jobStatus === Status.HOLD) {
      return Colors.red2;
    } else {
      return Colors.inprgsStatustxt;
    }
  };

  useEffect(() => {
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails]);

  if (!WoData) {
    return (
      <View style={NotesStyles.loaderView}>
        <Loader />
      </View>
    );
  }

  return (
    <View style={NotesStyles.mainView}>
      <View style={NotesStyles.marginViewTop}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <View style={NotesStyles.iconMainView}>
            <Icon
              name={Strings.ARROWBACK}
              size={IconSizes.MEDIUM}
              color={Colors.shadow}
              style={NotesStyles.IconLeftMargin}
            />
            <View style={NotesStyles.headerMainView}>
              <Text style={NotesStyles.headerText}>Notes</Text>
            </View>
            <TouchableOpacity>
              <View style={NotesStyles.iconViewTopMargin}>
                <Icon
                  name={Strings.ELLIPSISVERTICAL}
                  size={IconSizes.SMALL}
                  style={{color: Colors.black}}
                />
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        <View style={NotesStyles.woView}>
          <View style={NotesStyles.direction}>
            <Text style={NotesStyles.wotxtStyle}>
              {Strings.WORKORDER3}
              {route.params.sono}
            </Text>
            <Text numberOfLines={1} style={NotesStyles.custName}>
              .{route.params.customerName}
            </Text>
          </View>
          <View>
            <Text style={[NotesStyles.jobStatusStyle, {color: getColor()}]}>
              {route.params.jobStatus}
            </Text>
          </View>
        </View>
        <View
          style={[NotesStyles.bottomLine, {borderBottomColor: getColor()}]}
        />
      </View>
      <FlatList
        data={WoData.notes}
        extraData={WoData.notes}
        keyExtractor={item => item.id}
        initialNumToRender={WoData.noteslength}
        renderItem={({item}) => (
          <NotesItem item={item} params={route.params} action={true} />
        )}
      />
    </View>
  );
};

export default Notes;

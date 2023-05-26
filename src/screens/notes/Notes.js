import React, {useEffect} from 'react';
import {View, FlatList} from 'react-native';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import NotesStyles from './NotesStyles';
import NotesItem from '../workorderdetails/NotesItem';

const Notes = ({route, navigation}) => {
  const {woId, custId} = route.params;
  const [WoData, setWoData] = React.useState(null);

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(woId, user, custId);
    setWoData(res);
  }, [woId, custId]);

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
      <FlatList
        data={
          WoData.notes !== null || WoData.notes !== ''
            ? WoData.notes.sort(
                (a, b) => new Date(b.date_created) - new Date(a.date_created),
              )
            : ''
        }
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

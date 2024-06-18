import {FlatList, StyleSheet, View} from 'react-native';
import React, { useEffect } from 'react';
import Workorderstyles from './WorkorderStyles';
import WoList from './WoList';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import db from '../../../sqlDatabase/SqliteMainDb';

const WorkorderList = ({
  workorderList,
  params,
  navigation,
  loadMoreData,
  selectedStatus,
  isRefreshing,
  onRefresh,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const filteredWorkOrders =
    selectedStatus && selectedStatus?.length
      ? workorderList.filter(order => selectedStatus.includes(order.status))
      : workorderList;




  return (
    <View style={styles.container}>
      {filteredWorkOrders?.length > 0 ? (
        <FlatList
          data={filteredWorkOrders}
          keyExtractor={item => item?.id?.toString()}
          initialNumToRender={5}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          renderItem={({item}) => {
            if (!item) {
              return null;
            }
            return (
              <WoList item={item} params={params} navigation={navigation} />
            );
          }}
        />
      ) : (
        <View style={Workorderstyles.noWoView}>
          <CustomText
            txtStyle={Workorderstyles.noWoTxt(fontSize)}
            text={Strings.THEREARENOWOTODISPLAY}
          />
        </View>
      )}
    </View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1, marginBottom: 10},
});



// import React, { useState } from 'react';
// import {
//   SafeAreaView,
//   StyleSheet,
//   ScrollView,
//   View,
//   Text,
//   FlatList,
//   StatusBar,
//   Button,
// } from 'react-native';

// import BackgroundFetch from "react-native-background-fetch";

// const App = () => {
//   const [events, setEvents] = useState([]);

//   const initBackgroundFetch = async () => {
//     // BackgroundFetch event handler.
//     const onEvent = async (taskId) => {
//       console.log('[BackgroundFetch] task: ', taskId);
//       // Simulate a possibly long-running asynchronous task with a Promise.
//       await addEvent(taskId);
//       // IMPORTANT:  You must signal to the OS that your task is complete.
//       BackgroundFetch.finish(taskId);
//     }

//     // Timeout callback is executed when your Task has exceeded its allowed running-time.
//     const onTimeout = async (taskId) => {
//       console.warn('[BackgroundFetch] TIMEOUT task: ', taskId);
//       BackgroundFetch.finish(taskId);
//     }

//     // Initialize BackgroundFetch only once when component mounts.
//     let status = await BackgroundFetch.configure({ minimumFetchInterval: 15 }, onEvent, onTimeout);

//     console.log('[BackgroundFetch] configure status: ', status);
//   }

//   const addEvent = (taskId) => {
//     // Simulate adding an event with current timestamp to the state.
//     setEvents(prevEvents => [
//       ...prevEvents,
//       {
//         taskId: taskId,
//         timestamp: new Date().toString()
//       }
//     ]);
//   }

//   const handleStartService = () => {
//     initBackgroundFetch();
//     console.log('BackgroundFetch service started.');
//   };

//   return (
//     <SafeAreaView>
//       <ScrollView contentInsetAdjustmentBehavior="automatic">
//         <View style={styles.body}>
//           <View style={styles.sectionContainer}>
//             <Text style={styles.sectionTitle}>BackgroundFetch Demo</Text>
//           </View>
//           <View style={styles.sectionContainer}>
//             <Button
//               title="Start Background Service"
//               onPress={handleStartService}
//             />
//           </View>
//           <View style={styles.sectionContainer}>
//             <FlatList
//               data={events}
//               renderItem={({ item }) => (
//                 <Text>[{item.taskId}]: {item.timestamp}</Text>
//               )}
//               keyExtractor={item => item.timestamp}
//             />
//           </View>
//         </View>
//       </ScrollView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   scrollView: {
//     backgroundColor: 'lightgray',
//   },
//   body: {
//     backgroundColor: 'white',
//     paddingHorizontal: 24,
//     paddingVertical: 32,
//   },
//   sectionContainer: {
//     marginBottom: 16,
//   },
//   sectionTitle: {
//     fontSize: 24,
//     fontWeight: '600',
//     color: 'black',
//   },
// });

// export default App;


import { FlatList, StyleSheet, View } from 'react-native';
import React from 'react';
import Workorderstyles from './WorkorderStyles';
import WoList from './WoList';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import AsyncStorage from '@react-native-async-storage/async-storage';
const WorkorderList = ({
  workorderList,
  params,
  navigation,
  loadMoreData,
  selectedStatus,
}) => {
  const filteredWorkOrders =
    selectedStatus && selectedStatus?.length
      ? workorderList.filter(order => selectedStatus.includes(order.status))
      : workorderList;

  const [scrollposition, setscrollposition] = React.useState(0);
  const scrollRef = React.useRef(0);
  // const handlescroll = async (e) => {
  //   console.log(e.nativeEvent.contentOffset.y, "scrollTo");
  //   let scrolllpoint = e.nativeEvent.contentOffset.y;
  //   setscrollposition(scrolllpoint);
  //   await AsyncStorage.setItem('scrollmark', JSON.stringify(scrolllpoint));
  // };

  // React.useEffect(() => {
  //   async function getScrollPoint() {
  //     console.log(await AsyncStorage.getItem('scrollmark'), "areynahi")
  //     let getscrollItem = await AsyncStorage.getItem('scrollmark');
  //     console.log(parseInt(getscrollItem), "position")
  //     console.log(getscrollItem, "getscrollItem")
  //     setscrollposition(parseInt(getscrollItem));
  //     scrollRef.current = getscrollItem;
  //   }
  //   getScrollPoint();
  // }, [scrollposition]);

  React.useCallback(() => {
    // Retrieve stored scroll position
  async function getscrolledPoistion(){
    AsyncStorage.getItem('scrollPosition')
      .then((position) => {
        if (position) {
          setscrollposition(parseFloat(position));
          console.log(position,"position");
        }
      });
    }
    getscrolledPoistion();
  }, [setscrollposition]);

  const handleScroll = async (event) => {
    const position = event.nativeEvent.contentOffset.y;
    setscrollposition(position);

    // Store scroll position
   await AsyncStorage.setItem('scrollPosition', JSON.stringify(position));
   console.log( await AsyncStorage.setItem('scrollPosition', JSON.stringify(position)),"scrolledTo")
  };

  return (
    <View style={styles.container}>
      {filteredWorkOrders?.length > 0 ? (
        <FlatList
          ref={scrollRef}
          data={filteredWorkOrders}
          onScroll={handleScroll}
          contentOffset={{ y: scrollposition }}
          keyExtractor={item => item?.id?.toString()}
          initialNumToRender={5}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
          renderItem={({ item }) => {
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
            txtStyle={Workorderstyles.noWoTxt}
            text={Strings.THEREARENOWOTODISPLAY}
          />
        </View>
      )}
    </View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: { flex: 1, marginBottom: 10 },
});

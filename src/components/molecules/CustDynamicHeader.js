import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Alert} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  FlexProps,
  JustifyContentProps,
  FontWeight,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  IconNames,
} from '../../utils/Values';
import {HandleModeChange} from '../../utils/OrientationChange';
import Icon from 'react-native-vector-icons/Ionicons';
import {Image} from 'react-native';
import {
  BOTTOM_TAB_NAVIGATION,
  Status,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {Dimensions} from 'react-native';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import {SubNavigation} from '../../navigation/SubNavigation';
import db from '../../sqlDatabase/SqliteMainDb';
import {useFontSize} from '../FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import {EventRegister} from 'react-native-event-listeners';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
import {useIsFocused} from '@react-navigation/native';

const FilterMain = '../../assets/Images/FilterIcon.png';
const BackArrow = '../../assets/Images/backArroweimg.png';

const CustDynamicHeader = ({route, navigation, title}) => {
  console.log(title,"lkjhgfxzxcvh09876543")
  console.log(route,"lkjhgfxzxcvh09876543")
  console.log(navigation,"lkjhgfxzxcvh09876543")
  const [customerTotalData, setcustomerTotalData] = React.useState([]);
  const [collapsableValue, setcollapsableValue] = React.useState(false);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] = React.useState(false);
  const [attachmentPicker,setAttachmentPicker] = React.useState(false);
  const isFocused = useIsFocused();
  let orientation = HandleModeChange();
  const {fontSize, iconSize} = useFontSize();
  const handleIconPress = () => {
    SubNavigation({
      to: 'CustomerEditScreen',
      params: {custNo: route?.custItem},
      navigation: navigation,
    });
  };

  const custData = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [route?.custItem],
        async (_, results) => {
          if (results.rows.length > 0) {
            let customerAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerAllData.push(results.rows.item(i));
            }
            setcustomerTotalData(customerAllData);
          } else {
          }
        },
        (_, error) => {},
      );
    });
  };
  React.useEffect(() => {
    custData();
  }, []);


  React.useEffect(() => {
    setDetailsHeaderModalVisable(false);
  }, [isFocused]);

  const expandAllCustomersHandle = async () => {
    setcollapsableValue(!collapsableValue);
    EventRegister.emit('EXPANDED_ALL_CUSTOMERS', collapsableValue);
  };


  // const expandAllGalleryHandle = async () => {
  //   setcollapsableValue(!collapsableValue);
  //   EventRegister.emit('EventListener for Cutomer Library add', collapsableValue);
  // };

    const getActionOnHeader = async() => {
      if (title === 'Library') {
        setDetailsHeaderModalVisable(false);
        setAttachmentPicker(!attachmentPicker);
      }
    };

    const handleNewStatusPush = newStatus => {
      
    };

  return (
      <View>
        <View style={styles.subView}>
          <View style={styles.backButtonView}>
            <TouchableOpacity
              onPress={() => {
                navigation.goBack();
                // SubNavigation({
                //   to: BOTTOM_TAB_NAVIGATION,
                //   params: '',
                //   navigation: navigation,
                //   custItem: route?.custItem,
                // });
              }}>
              <Image
                source={require(BackArrow)}
                style={styles.backbutton(iconSize)}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.titileView}>
            {customerTotalData?.map(item => (
              <View
                style={{
                  flex: 1,
                  flexDirection: FlexProps.DIRECTIONROW,
                  justifyContent: 'space-between',
                }}>
                <View style={styles.custTitleView(orientation)}>
                  <TouchableOpacity onPress={() => expandAllCustomersHandle()}>
                    <View style={{flexDirection: 'row'}}>
                      <Text numberOfLines={1} style={styles.title1(fontSize)}>
                        {item.name}
                      </Text>
                      <Text numberOfLines={1} style={styles.title2(fontSize)}>
                        {' '}
                        ({item.customer_id})
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
                <View style={styles.rightSideView}>
                  {/* required code */}
                  {/* {route?.custItem?.status === Status.COMPLETED ? ( */}
                  {route?.status === 'COMPL' ? (
                    ''
                  ) : (
                    <View>
                      {title === Strings.TITLECUSTINFO ? (
                        <TouchableOpacity onPress={handleIconPress} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                          <Icon
                            name={'pencil'}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            color={Colors.shadow}
                            style={{height: 24, width: 24}}
                          />
                        </TouchableOpacity>
                      ) :
                        title === 'Library' ? (
                        // <TouchableOpacity onPress={handleIconPress}>
                        //   <Icon
                        //     name={'pencil'}
                        //     size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        //     color={Colors.shadow}
                        //     style={{height: 24, width: 24}}
                        //   />
                        // </TouchableOpacity>
                            <TouchableOpacity onPress={() => getActionOnHeader()}>
                                    <Icon
                                      name={IconNames.Add}
                                      size={increaseIconSize(IconSizes.SMALL, iconSize)}
                                      style={{color: Colors.black}}
                                    />
                                  </TouchableOpacity>
                      ) : (
                        ''
                      )}
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
          {/* <View style={styles.flexDir}>
            {title === Strings.TITLELIBRARY && (
              <View>
                <TouchableOpacity>
                  <Image
                    style={styles.image}
                    source={require(FilterMain)}
                    color={Colors.shadow}
                  />
                </TouchableOpacity>
              </View>
            )}
          </View> */}
        </View>
        <View style={styles.borderLine(orientation)} />
        <DetailHeaderModal
        handleWorkFlowHeaderModal={() => setDetailsHeaderModalVisable(false)}
        handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
        navigation={navigation}
        route={route}
        isFocused={isFocused}
        isSearch={Strings.GLOBALSEARCH}
        handleNewStatusPush={handleNewStatusPush}
        title={title}
        reference_id={route?.custItem}
        reference_type={10}
        wonum={route?.wonum}
        attachmentPicker={attachmentPicker}
      />
      </View>
  );
};
export default CustDynamicHeader;

const styles = StyleSheet.create({
  custTitleView: orientation => ({
    // width: (WINDOWWIDTH * 85) / 100,
    width: orientation === Varaitions.LANDSCAPE ? '90%' : '70%',
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'red',
  }),
  line: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
  },
  flexDir: {flexDirection: FlexProps.DIRECTIONROW},
  bottomView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  image: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  title2: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginTop: 5,
    marginLeft: 3,
  }),
  title1: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.4,
  }),
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // paddingHorizontal: paddingValues.PADDING_10,
    // marginTop: 2,
    width: '100%',
    height: 30,
    // backgroundColor: 'red',
    alignItems: 'center',
  },
  borderLine: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  }),
  mainView: {marginTop: 20},
  pencilIconView: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  backbutton: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  titileView: {
    // width: WINDOWWIDTH,
    justifyContent: 'space-between',
  },
  backButtonView: {
    // width: (WINDOWWIDTH * 8) / 100,
    height: 30,
    alignSelf: 'center',
    justifyContent: 'center',
    // backgroundColor: 'green',
    alignItems: 'center',
    paddingHorizontal: 7,
  },
  rightSideView: {
    // width: (WINDOWWIDTH * 10) / 100,
    // width: '100%',
    height: 30,
    alignSelf: 'center',
    justifyContent: 'center',
    // backgroundColor: 'violet',
  },
  pencilIcon: orientation => ({
    height: 40,
    width: 40,
    // backgroundColor: 'red',
  }),
});

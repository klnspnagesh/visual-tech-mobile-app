import React from 'react';
import {View, Text, Image, TouchableOpacity, Alert} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {
  notesTagsTypes,
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import MemoryBoardModalPreview from './MemoryBoardModalPreview';
import {SubNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
import {useNavigation} from '@react-navigation/native';
import {useFontSize} from '../../components/FontSizeContext';
import db from '../../sqlDatabase/SqliteMainDb';
import {HandleModeChange} from '../../utils/OrientationChange';

const MemoryBoardNoteItem = ({item, removeItem, onRefresh}) => {
  const {fontSize, iconSize} = useFontSize();
  const navigation = useNavigation();

  let orientation = HandleModeChange();
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [mbeqptnote, setmbeqptnote] = React.useState('');

  const [workflowflag, setworkflowflag] = React.useState(false);
  const [eqptflag, seteqptflag] = React.useState(false);

  // const getMemoryInfoPreview = React.useCallback(async () => {
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       'SELECT * FROM recent_view WHERE  reference_type=?',
  //       [notesTagsTypes.equipment],
  //       async (_, results) => {
  //         if (results.rows.length > 0) {
  //           let memoryNoteDataPreview = [];
  //           for (let i = 0; i < results.rows.length; i++) {
  //             memoryNoteDataPreview.push(results.rows.item(i));
  //           }

  //           // Handle the data according to your needs
  //           let mNote = memoryNoteDataPreview[0];
  //           console.log(mNote, 'linejasghdhjgsa');
  //           // const descText = preview?.note ? preview?.note : mNote?.note;
  //           // setDescription(descText);
  //           setmbeqptnote(mNote);

  //           // setmemoryBoardNote(mNote);
  //         } else {
  //           // Handle case when there are no results
  //         }
  //       },
  //       (_, error) => {
  //         console.error('SQL error:', error);
  //         // Handle SQL error
  //       },
  //     );
  //   });
  // }, []);

  // React.useEffect(() => {
  //   getMemoryInfoPreview();
  // }, [item]);

  // const getMemoryBoardEqptPreview = async () => {
  //   if (item?.type === 'EQUIPMENT') {
  //     db.transaction(tx => {
  //       tx.executeSql(
  //         `SELECT rv.*, eq.*
  //        FROM recent_view rv
  //        INNER JOIN equipment eq ON rv.reference_id = eq.equipment_id
  //        WHERE rv.reference_type = ?`,
  //         [notesTagsTypes.equipment], // Assuming reference_type 20 is used to filter recent_view
  //         async (_, results) => {
  //           if (results.rows.length > 0) {
  //             let memoryNoteDataPreview = [];
  //             for (let i = 0; i < results.rows.length; i++) {
  //               memoryNoteDataPreview.push(results.rows.item(i));
  //             }
  //             let mNote = memoryNoteDataPreview[0];

  //             setSelectedItem(mNote);
  //             // setmemoryBoardNote(mNote);
  //           } else {
  //             // Handle case when there are no results
  //           }
  //         },
  //         (_, error) => {
  //           // Handle SQL error
  //         },
  //       );
  //     });
  //   } else {
  //     setSelectedItem(item);
  //   }
  // };

  // React.useEffect(() => {
  //   getMemoryBoardEqptPreview();
  // }, []);

  const renderNoteType = () => {
    if (item.type === 'WORKORDER') {
      return (
        <TouchableOpacity
          onPress={() => {
            SubNavigation({
              to: TOP_TABS_NAVIGATION,
              screen: Strings.DETAILS,
              params: {
                sono: item.reference_id,
                interfacenumber: item.interface_number,
                custNo: item.customer_id,
                customerName: item.customer_name,
                customerDesc: item.note,
                jobStatus: item.status,
              },
              navigation: navigation,
            });
          }}>
          <View>
            <View
              style={{
                paddingHorizontal: 7,
                flexDirection: 'row',
                marginTop: 5,
              }}>
              <Image
                style={{
                  height: increaseIconSize(IconSizes.SMALL, iconSize),
                  width: increaseIconSize(IconSizes.SMALL, iconSize),
                }}
                source={
                  reference_type.find(it => it?.id === item?.reference_type)
                    ?.imageUrl
                }
              />
              <Text
                style={{
                  fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  color: 'black',
                  paddingHorizontal: 5,
                }}>
                Work Order #{item.reference_id}
              </Text>
            </View>
            <View>
              <View style={{flexDirection: 'row', paddingHorizontal: 9}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                  }}>
                  Customer Name :
                </Text>
                <Text
                  numberOfLines={1}
                  style={{
                    marginLeft: 5,
                    width: '60%',
                    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
                    fontFamily: FontsFamily.SOFIAPRO,
                    color: 'black',
                    paddingHorizontal: 5,
                  }}>
                  {item.customer_name}
                </Text>
              </View>
            </View>
            <View>
              <View style={{flexDirection: 'row', paddingHorizontal: 9}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                  }}>
                  Note :
                </Text>
                <Text style={{marginLeft: 5, width: '86%'}}>{item.note}</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      );
    } else if (item?.type === 'EQUIPMENT') {
      return (
        <TouchableOpacity
          onPress={() => {
            setMemoryBoardPreview(!MemoryBoardPreview);

            // setworkflowflag(true);
            // seteqptflag(true);
            setSelectedItem(item);
          }}>
          <View>
            <View
              style={{
                paddingHorizontal: 7,
                flexDirection: 'row',
                marginTop: 5,
              }}>
              <Image
                source={require('../../assets/Images/inkedEqpt.png')}
                style={{height: 20, width: 22, marginTop: 2}}
              />
              {/* <Image
                style={{height: 20, width: 22, marginTop: 2}}
                source={
                  reference_type.find(it => it?.id === item?.reference_type)
                    ?.imageUrl
                }
              /> */}

              <Text
                style={{
                  fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  color: 'black',
                  paddingHorizontal: 5,
                }}>
                {item.equipment_type}
              </Text>

              {/* <Text
                numberOfLines={1}
                style={{
                  fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  color: 'black',
                  paddingHorizontal: 5,
                  // marginTop: 2,
                  width: '90%',
                }}>
                {item?.equipment_type}
              </Text> */}
            </View>
            <View>
              <View
                style={{
                  flexDirection: 'row',
                  paddingHorizontal: 5,
                  justifyContent: 'space-between',
                }}>
                <View style={{flexDirection: 'row'}}>
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      color: 'black',
                      marginLeft: 3,
                    }}>
                    Model #:
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      marginLeft: 5,
                      width:
                        orientation === Varaitions.LANDSCAPE ? '50%' : '40%',
                    }}>
                    {item.model_number}
                  </Text>
                </View>

                <View style={{flexDirection: 'row'}}>
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      color: 'black',
                    }}>
                    Serial #:
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      marginLeft: 5,
                      width:
                        orientation === Varaitions.LANDSCAPE ? '50%' : '40%',
                    }}>
                    {item.serial_number}
                  </Text>
                </View>
                {/* <View
              style={{
                flex: 1,
                flexDirection: 'row',
                justifyContent: 'flex-end',
              }}>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                  color: 'black',
                }}>
                Address #:
              </Text>
              <Text numberOfLines={1} style={{width: 10, marginRight: 20}}>
                {item.address}
              </Text>
            </View> */}
              </View>
            </View>

            <View>
              <View style={{flexDirection: 'row', paddingHorizontal: 9}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                  }}>
                  Note:
                </Text>
                <Text style={{marginLeft: 5, width: '90%'}}>
                  {item.recent_view_note}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      );
    } else if (item?.type === 'WORKFLOW') {
      return (
        <TouchableOpacity
          onPress={() => {
            setMemoryBoardPreview(!MemoryBoardPreview);

            setSelectedItem(item);
          }}>
          <View>
            <View
              style={{
                paddingHorizontal: 7,
                flexDirection: 'row',
                marginTop: 5,
              }}>
              <Image
                style={{
                  height: increaseIconSize(25, iconSize),
                  width: increaseIconSize(20, iconSize),
                }}
                source={
                  reference_type.find(it => it?.id === item?.reference_type)
                    ?.imageUrl
                }
              />

              <Text
                style={{
                  fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  color: 'black',
                  paddingHorizontal: 5,
                }}>
                {item.label}
              </Text>
            </View>

            <View>
              <View style={{flexDirection: 'row', paddingHorizontal: 9}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                  }}>
                  Description:
                </Text>
                <Text numberOfLines={1} style={{marginLeft: 5, width: '60%'}}>
                  {item.desc}
                </Text>
              </View>
            </View>

            <View>
              <View style={{flexDirection: 'row', paddingHorizontal: 9}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                  }}>
                  Note:
                </Text>
                <Text style={{marginLeft: 5, width: '90%'}}>{item.note}</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      );
    } else if (item?.type === 'CUSTOMER') {
      return (
        <TouchableOpacity
          onPress={() => {
            setMemoryBoardPreview(!MemoryBoardPreview);
            setSelectedItem(item);
          }}>
          <View>
            <View
              style={{
                paddingHorizontal: 7,
                flexDirection: 'row',
                marginTop: 5,
              }}>
              <Image
                style={{height: 20, width: 28, resizeMethod: 'contain'}}
                source={
                  reference_type.find(it => it?.id === item?.reference_type)
                    ?.imageUrl
                }
              />

              <Text
                numberOfLines={1}
                style={{
                  fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  color: 'black',
                  paddingHorizontal: 5,
                  width: (WINDOWWIDTH * 75) / 100,
                }}>
                {item.customer_name}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                paddingHorizontal: 5,
                justifyContent: 'space-between',
              }}>
              <View style={{flexDirection: 'row'}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                    marginLeft: 3,
                  }}>
                  Customer #:
                </Text>
                <Text numberOfLines={1} style={{marginLeft: 5}}>
                  {item.reference_id}
                </Text>
              </View>

              <View style={{flexDirection: 'row'}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                  }}>
                  Address #:
                </Text>
                <Text numberOfLines={1} style={{marginLeft: 5, width: 90}}>
                  {item.address}
                </Text>
              </View>
              {/* <View
              style={{
                flex: 1,
                flexDirection: 'row',
                justifyContent: 'flex-end',
              }}>
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                  color: 'black',
                }}>
                Address #:
              </Text>
              <Text numberOfLines={1} style={{width: 10, marginRight: 20}}>
                {item.address}
              </Text>
            </View> */}
            </View>
            <View>
              <View style={{flexDirection: 'row', paddingHorizontal: 9}}>
                <Text
                  style={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    color: 'black',
                  }}>
                  Note:
                </Text>
                <Text style={{marginLeft: 5, width: '90%'}}>{item.note}</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      );
    } else {
      return null; // Handle other types if necessary
    }
  };

  const reference_type = [
    {
      id: notesTagsTypes.customer,
      imageUrl: require('../../assets/Images/contactsImage.jpg'),
    }, //customer
    {
      id: notesTagsTypes.work_order,
      imageUrl: require('../../assets/Images/filerromdoc.png'),
    }, //workorder
    {
      id: notesTagsTypes.equipment,
      imageUrl: require('../../assets/Images/inkedEqpt.png'),
    }, //eqpt
    {
      id: notesTagsTypes.work_order_work_flow,
      imageUrl: require('../../assets/Images/focusWrench.png'),
    }, //workflow
  ];

  return (
    <View
      style={{
        // maxHeight: (WINDOWWIDTH * 95) / 100,
        // width: (WINDOWWIDTH * 90) / 100,
        width: orientation === Varaitions.LANDSCAPE ? '97%' : '97%',
        borderWidth: 1,
        borderColor: '#BDBDBD',
        marginTop: 5,
        borderRadius: 5,
        // padding: 7,
      }}>
      {renderNoteType()}

      {MemoryBoardPreview && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryBoardPreview(false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          preview={selectedItem}
          removeItem={removeItem}
          pageName={'MediaCenter'}
          onRefresh={onRefresh}
          // workflowpreview={true}
          // // flag={workflowflag === true ? workflowpreview === true : ''}
          // // flag={eqptflag === true ? eqptType === true : ''}
          // eqptType={true}
          // customermbnote={true}
          // setIsInMemoryBoardState={() => setMemoryBoardPreview(false)}
          setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
          mBoardProps={{
            sono: item.id ? item?.id : item?.work_order_id,
            custNo: item?.Customer?.id,
            customerName: item?.Customer?.name,
          }}
        />
      )}
    </View>
  );
};

export default MemoryBoardNoteItem;

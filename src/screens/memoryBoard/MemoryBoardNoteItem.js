import React from 'react';
import {View, Text, Image,Pressable,StyleSheet} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {
  notesTagsTypes,
  Varaitions,
  WINDOWWIDTH,
} from '../../utils/constants';
import MemoryBoardModalPreview from './MemoryBoardModalPreview';
import {useNavigation} from '@react-navigation/native';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';

import EquipIcon from '../../assets/Images/equipment.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import ClipBoardIcon from '../../assets/Images/clipboard.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';

const MemoryBoardNoteItem = ({item, removeItem, onRefresh}) => {
  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const navigation = useNavigation();

  let orientation = HandleModeChange();
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);


  const renderNoteType = () => {
    if (item?.reference_type === notesTagsTypes['work_order']) {
      return (
        <Pressable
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
    alignItems: 'center',
  }}
>
  <ClipBoardIcon width={iconSizeValue} height={iconSizeValue} />

<View
  style={{
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    flex: 1,
  }}
>
  {/* Work Order Name */}
  <Text
    numberOfLines={1}
    ellipsizeMode="tail"
    style={{
      maxWidth: '60%',   // 👈 limit to 60%
      fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
      fontFamily: FontsFamily.SOFIAPROBOLD,
      color: 'black',
    }}
  >
    {item?.name}
  </Text>

  {/* Work Order Number */}
  <Text
    numberOfLines={1}
    style={{
      fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
      fontFamily: FontsFamily.SOFIAPROBOLD,
      color: 'black',
    }}
  >
    {' '}
    #{MathTruncHandler(item.interface_number) ||
      MathTruncHandler(item.work_order_id)}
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
                  Customer Name :
                </Text>
                <Text
                  numberOfLines={1}
                  style={{
                    // marginLeft: 5,
                    width: '60%',
                    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
                    fontFamily: FontsFamily.SOFIAPRO,
                    color: 'black',
                    paddingHorizontal: 5,
                    marginTop:3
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
        </Pressable>
      );
    } else if (item?.reference_type === notesTagsTypes['equipment']) {
      return (
        <Pressable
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
              <EquipIcon width={iconSizeValue} height={iconSizeValue} />

              <Text
                style={{
                  fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
                  fontFamily: FontsFamily.SOFIAPROBOLD,
                  color: 'black',
                  paddingHorizontal: 5,
                }}>
                {item.equipment_type}
              </Text>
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
        </Pressable>
      );
    } else if (item?.reference_type === notesTagsTypes['work_order_work_flow']) {
      return (
        <Pressable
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
        </Pressable>
      );
    } else if (item?.reference_type === notesTagsTypes['customer']) {
      return (
        <Pressable
          onPress={() => {
            setMemoryBoardPreview(!MemoryBoardPreview);
            setSelectedItem(item);
          }}>
          <View>
            <View style={styles.mainView}>
              <PersonsIcon width={iconSizeValue} height={iconSizeValue} />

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
        </Pressable>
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
        width: orientation === Varaitions.LANDSCAPE ? '97%' : '97%',
        borderWidth: 1,
        borderColor: '#BDBDBD',
        marginTop: 5,
        borderRadius: 5,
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

const styles = StyleSheet.create({
  mainView: {
    paddingHorizontal: 7,
    flexDirection: 'row',
    marginTop: 5,
  },
});

export default MemoryBoardNoteItem;

import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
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
import { useNavigation } from '@react-navigation/native';
import { useFontSize } from '../../components/FontSizeContext';
import { HandleModeChange } from '../../utils/OrientationChange';

import EquipIcon from '../../assets/Images/equipment.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import ClipBoardIcon from '../../assets/Images/clipboard.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';

const MemoryBoardNoteItem = ({ item, removeItem, onRefresh }) => {
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const navigation = useNavigation();
  const orientation = HandleModeChange();

  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);

  const reference_type = [
    {
      id: notesTagsTypes.customer,
      imageUrl: require('../../assets/Images/contactsImage.jpg'),
    },
    {
      id: notesTagsTypes.work_order,
      imageUrl: require('../../assets/Images/filerromdoc.png'),
    },
    {
      id: notesTagsTypes.equipment,
      imageUrl: require('../../assets/Images/inkedEqpt.png'),
    },
    {
      id: notesTagsTypes.work_order_work_flow,
      imageUrl: require('../../assets/Images/focusWrench.png'),
    },
  ];

  const renderNoteType = () => {
    const openPreview = () => {
      setMemoryBoardPreview(!MemoryBoardPreview);
      setSelectedItem(item);
    };

    if (item?.reference_type === notesTagsTypes['work_order']) {
      return (
        <Pressable onPress={openPreview}>
          <View>
            <View style={styles.rowCenter}>
              <ClipBoardIcon width={iconSizeValue} height={iconSizeValue} />

              <View style={styles.flexRowAlignCenter}>
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={styles.nameTextLimit(fontSize)}>
                  {item?.name}
                </Text>

                <Text
                  numberOfLines={1}
                  style={styles.boldText(fontSize,orientation)}>
                  {' '}
                  #{MathTruncHandler(item.interface_number) ||
                    MathTruncHandler(item.work_order_id)}
                </Text>
              </View>
            </View>

            <View style={styles.rowPadding9}>
              <Text style={styles.mediumLabel}>Customer Name :</Text>
              <Text
                numberOfLines={1}
                style={styles.customerNameText(fontSize)}>
                {item.customer_name}
              </Text>
            </View>

            <View style={styles.rowPadding9}>
              <Text style={styles.mediumLabel}>Note :</Text>
              <Text style={styles.noteWide}>{item.note}</Text>
            </View>
          </View>
        </Pressable>
      );
    }

    if (item?.reference_type === notesTagsTypes['equipment']) {
      return (
        <Pressable onPress={openPreview}>
          <View>
            <View style={styles.rowCenterNoAlign}>
              <EquipIcon width={iconSizeValue} height={iconSizeValue} />
              <Text style={styles.equipmentText(fontSize)}>
                {item.equipment_type} - {item.equipment_note}
              </Text>
            </View>

            <View style={styles.rowSpaceBetween}>
              <View style={styles.row}>
                <Text style={styles.mediumLabelWithMargin}>Model #:</Text>
                <Text
                  numberOfLines={1}
                  style={styles.modelSerialText(orientation)}>
                  {item.model_number}
                </Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.mediumLabel}>Serial #:</Text>
                <Text
                  numberOfLines={1}
                  style={styles.modelSerialText(orientation)}>
                  {item.serial_number}
                </Text>
              </View>
            </View>

            <View style={styles.rowPadding9}>
              <Text style={styles.mediumLabel}>Note:</Text>
              <Text style={styles.noteWide}>
                {item.recent_view_note}
              </Text>
            </View>
          </View>
        </Pressable>
      );
    }

    if (item?.reference_type === notesTagsTypes['work_order_work_flow']) {
      return (
        <Pressable onPress={openPreview}>
          <View>
            <View style={styles.rowCenterNoAlign}>
              <Image
                style={styles.workflowImage(iconSize)}
                source={
                  reference_type.find(
                    it => it?.id === item?.reference_type,
                  )?.imageUrl
                }
              />

              <Text style={styles.equipmentText(fontSize)}>
                {item.label}
              </Text>
            </View>

            <View style={styles.rowPadding9}>
              <Text style={styles.mediumLabel}>Description:</Text>
              <Text numberOfLines={1} style={styles.descriptionText}>
                {item.desc}
              </Text>
            </View>

            <View style={styles.rowPadding9}>
              <Text style={styles.mediumLabel}>Note:</Text>
              <Text style={styles.noteWide}>{item.note}</Text>
            </View>
          </View>
        </Pressable>
      );
    }

    if (item?.reference_type === notesTagsTypes['customer']) {
      return (
        <Pressable onPress={openPreview}>
          <View>
            <View style={styles.mainView}>
              <PersonsIcon width={iconSizeValue} height={iconSizeValue} />

              <Text
                numberOfLines={1}
                style={styles.customerTitle(fontSize)}>
                {item.customer_name}
              </Text>
            </View>

            <View style={styles.rowSpaceBetween}>
              <View style={styles.row}>
                <Text style={styles.mediumLabelWithMargin}>
                  Customer #:
                </Text>
                <Text numberOfLines={1} style={styles.marginLeft5}>
                  {item.reference_id}
                </Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.mediumLabel}>Address #:</Text>
                <Text
                  numberOfLines={1}
                  style={styles.customerWidthText}>
                  {item.address}
                </Text>
              </View>
            </View>

            <View style={styles.rowPadding9}>
              <Text style={styles.mediumLabel}>Note:</Text>
              <Text style={styles.noteWide}>{item.note}</Text>
            </View>
          </View>
        </Pressable>
      );
    }

    return null;
  };

  return (
    <View style={styles.mainContainer}>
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
          setIsInMemoryBoardState={() =>
            setIsInMemoryBoard(false)
          }
          assignmentId={item?.assignment_id}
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
  mainContainer: {
    width: '97%',
    borderWidth: 1,
    borderColor: '#BDBDBD',
    marginTop: 5,
    borderRadius: 5,
  },

  rowCenter: {
    paddingHorizontal: 7,
    flexDirection: 'row',
    marginTop: 5,
    alignItems: 'center',
  },

  rowCenterNoAlign: {
    paddingHorizontal: 7,
    flexDirection: 'row',
    marginTop: 5,
  },

  row: {
    flexDirection: 'row',
  },

  rowSpaceBetween: {
    flexDirection: 'row',
    paddingHorizontal: 5,
    justifyContent: 'space-between',
  },

  rowPadding9: {
    flexDirection: 'row',
    paddingHorizontal: 9,
  },

  flexRowAlignCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    flex: 1,
  },

  boldText: (fontSize,orientation) => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: 'black',
     width:
      orientation === Varaitions.LANDSCAPE ? '90%' : '40%',
  }),

  nameTextLimit: fontSize => ({
    maxWidth: '60%',
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: 'black',
  }),

  customerNameText: fontSize => ({
    width: '60%',
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: 'black',
    paddingHorizontal: 5,
    marginTop: 3,
  }),

  mediumLabel: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: 'black',
  },

  mediumLabelWithMargin: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: 'black',
    marginLeft: 3,
  },

  equipmentText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: 'black',
    paddingHorizontal: 5,
  }),

  modelSerialText: orientation => ({
    marginLeft: 5,
    width:
      orientation === Varaitions.LANDSCAPE ? '50%' : '40%',
  }),

  workflowImage: iconSize => ({
    height: increaseIconSize(25, iconSize),
    width: increaseIconSize(20, iconSize),
  }),

  descriptionText: {
    marginLeft: 5,
    width: '60%',
  },

  noteWide: {
    marginLeft: 5,
    width: '90%',
  },

  customerTitle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: 'black',
    paddingHorizontal: 5,
    width: (WINDOWWIDTH * 75) / 100,
  }),

  customerWidthText: {
    marginLeft: 5,
    width: 90,
  },

  marginLeft5: {
    marginLeft: 5,
  },

  mainView: {
    paddingHorizontal: 7,
    flexDirection: 'row',
    marginTop: 5,
  },
});

export default MemoryBoardNoteItem;

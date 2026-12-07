import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import React, { useState } from 'react';
import {theme} from '../../../theme';
import {
  FlexProps,
  JustifyContentProps,
} from '../../../utils/Values';
import {LINKED_EQUIPMENT, Status} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import SaveIcon from '../../../assets/Images/save.svg';
import AddIconSvg from '../../../assets/Images/AddIcon.svg';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import useIsConnected from '../../../components/atoms/useIsConnected';
import CustomIcon from '../../../components/atoms/CustomIcon';
import CommonSyncIcon from '../../workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../../../components/organisms/DataSyncModal';
import { scale } from '../../../utils/Responsive';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import { useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { ADD_EQUIPMENT_TOUR_ID } from './AddEquipmentWalkthrough';
import { useRenamedText } from '../../../Hooks/usePageNames';
const AddEquipHeader = ({
  uiBackHandler,
  route,
  handleAddEquipmentSave,
  bulkSave,
  pageName,
  creation_type,
}) => {
  const {fontSize} = useFontSize();
  const saveTourRef = useWalkthroughTarget(ADD_EQUIPMENT_TOUR_ID, 'save');
  const rt = useRenamedText();
  const iconSizeValue = 24;
  // Pages whose changes are staged on this screen and applied with the Save icon.
  const hasSave = ['workorder', 'equipment', LINKED_EQUIPMENT].includes(pageName);
   const isConnected = useIsConnected();
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
   const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}
  return (
    <View>
      <View style={[styles.threeViews,{ flexDirection: 'row', alignItems: 'center' }]}>
        <View style={styles.leftView(hasSave)}>
          <Pressable
            testID={equipment_test_ids.equipment_add_header}
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_add_header}
            hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}
            onPress={!bulkSave ? uiBackHandler : undefined}
            activeOpacity={bulkSave ? 1 : 0.7}
            style={bulkSave ? {opacity: 0.5} : null}>
            <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
          </Pressable>
          {!isConnected && <CommonSyncIcon
            SyncErrorMsgModal={handleSyncPress}
          />}   
        </View>
        
        <View style={styles.titleView(pageName, hasSave)}>
          <Text
            style={styles.titleColor(fontSize)}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {creation_type === 'Duplicate'
              ? rt('Create Equipment333')
              : rt('Add Equipment')}
          </Text>
        </View>
        {(hasSave || pageName === 'workflows') && creation_type !== 'Duplicate' ? (
          <View style={pageName === 'workflows' ? {width: 15} : styles.saveView}>
            {bulkSave === true ? (
              <View style={styles.preogressINdicator}>
                <ActivityIndicator size="small" color={Colors.blue7} />
              </View>
            ) : (hasSave &&
            <View style={{flexDirection:'row',gap:scale(10)}}>

               {/* <Pressable
                hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}
                testID='AddEqptIcon'
                // onPress={() => {
                //   handleAddEquipmentSave();
                // }}
                >
                <AddIconSvg width={iconSizeValue} height={iconSizeValue} />
              </Pressable> */}

              <Pressable
                ref={saveTourRef}
                hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}
                testID={equipment_test_ids.equipment_save}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_save}
                onPress={() => {
                  handleAddEquipmentSave();
                }}>
                <SaveIcon width={iconSizeValue} height={iconSizeValue} />
              </Pressable>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.saveView} />
        )}
      </View>
      <View style={styles.subTitleView}>
        <Text numberOfLines={1} style={styles.subtitleColor(fontSize)}>
          {route?.params?.customerName}
        </Text>
      </View>
      <View style={styles.bottomLine} />
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
    </View>
    
  );
  
};

export default AddEquipHeader;

const styles = StyleSheet.create({
  bottomLine: {
    marginTop: 1,
    height: 2,
    backgroundColor: Colors.blue7,
  },
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    marginTop: 1,
  },
  leftView: hasSave => ({
    width: hasSave ? '20%' : '5%',
    alignItems: 'flex-start',
    flexDirection:'row'
  }),

  titleView: (pageName, hasSave) => ({
    width:
    hasSave
      ? '60%'
      : pageName === 'workflows'
      ? '90%'
      : '95%',
    justifyContent: 'center',
    alignItems: 'center',
  }),
  saveView: {
    width: '20%',
    alignItems: 'flex-end',
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 0.18,
  }),
  subtitleColor: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.14,
    paddingHorizontal: 5,
  }),
  subTitleView: {
    marginLeft: 5,
    width: '75%',
    alignSelf: Status.AUTO,
    marginVertical: 2,
  },
  preogressINdicator: {
    marginRight: 5,
    marginTop: 3,
  },
});

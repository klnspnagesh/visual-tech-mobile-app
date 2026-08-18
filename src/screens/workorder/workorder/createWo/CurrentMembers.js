import React from 'react';
import {View, Text,Image, StyleSheet, Pressable} from 'react-native';
import {useFontSize} from '../../../../components/FontSizeContext';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import Search from '../../../workorder/search/Search';
import {WoDetailsStyles} from '../../../workorderdetails/WoDetailsStyles';
import Colors from '../../../../utils/Colors';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';

const CurrentMembers = ({navigation}) => {
  const {fontSize, iconSize} = useFontSize();

  const handleSearchChange = text => {};

  return (
    <View style={styles.safeView}>
      <View style={styles.secondView}>
        <Pressable
          testID={work_order_test_ids.current_members_back}
          accessible={true}
          accessibilityLabel={work_order_test_ids.current_members_back}
          onPress={() => {
            navigation.goBack();
          }}>
          <View style={styles.iconView}>
            <Image
              style={styles.iconStyle(iconSize)}
              source={require('../../../../assets/Images/BackArrow.png')}
            />
          </View>
        </Pressable>

        <View style={styles.addcust}>
          <Text style={styles.addcustText(fontSize)}>
            {' '}
            Please select from below
          </Text>
        </View>

        <View style={styles.iconView}>
          <Image
            style={styles.iconStyle(iconSize)}
            source={require('../../../../assets/Images/User_add.png')}
          />
        </View>
      </View>

      <View style={styles.borderLine} />

      <View style={WoDetailsStyles.searchTop}>
        <Search
          onChangeText={handleSearchChange}
          placeholder="Type a name or number"
          placeholderTextColor={Colors.detailsSearch}
          width={'95%'}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.searchbgColor}
          inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
          borderBottomWidth={2}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
          iconColor={Colors.iconColor}
        />
      </View>

      <View style={{paddingVertical: 4, paddingHorizontal: 10}}>
        <Text style={styles.currentMemText(fontSize)}>
          Current members in work order:
        </Text>

        <Text style={styles.noneCurrentText(fontSize)}>None Currently</Text>
      </View>

      <View style={styles.main}>
        <Pressable>
          <View style={styles.second}>
            <View style={styles.imageText}>
              <View>
                <Image
                  source={require('../../../../assets/Images/ChatUser.png')}
                  style={styles.imageline(iconSize)}
                />
              </View>
              <Text style={styles.nameText(fontSize)}>
                First Name Last Name
              </Text>
            </View>
          </View>
        </Pressable>
      </View>
    </View>
  );
};

export default CurrentMembers;

const styles = StyleSheet.create({
  noneCurrentText: fontSize => ({
    fontFamily: FontsFamily.ROBOTO,
    fontWeight: '400',
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    lineHeight: 16,
    color: '#3A3D41',
  }),
  currentMemText: fontSize => ({
    fontFamily: FontsFamily.ROBOTO,
    fontWeight: '700',
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    lineHeight: 16,
    color: 'background: #050709',
  }),
  safeView: {
    flex: 1,
  },

  secondView: {
    flexDirection: 'row',
  },

  iconView: {
    padding: 5,
  },

  iconStyle: iconSize => ({
    height: increaseIconSize(28, iconSize),
    width: increaseIconSize(28, iconSize),
  }),

  addcust: {
    flex: 1,
    marginTop: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addcustText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: 'Roboto Bold',
    color: 'black',
  }),

  borderLine: {
    borderWidth: 0.7,
    borderColor: 'blue',
  },

  main: {
    paddingHorizontal: 5,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },

  imageText: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },

  imageline: iconSize => ({
    width: increaseIconSize(40, iconSize),
    height: increaseIconSize(40, iconSize),
  }),

  nameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    paddingHorizontal: 10,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
});

import React from 'react';
import {View, Text,Image, StyleSheet, Pressable} from 'react-native';
import {useFontSize} from '../../../../components/FontSizeContext';
import {theme, useThemeColors} from '../../../../theme';
import {
  FlexProps,
  SearchDimensions,
  alignProps,
  scaleIconBox,
} from '../../../../utils/Values';
import Search from '../../../workorder/search/Search';
import {WoDetailsStyles} from '../../../workorderdetails/WoDetailsStyles';
import Colors from '../../../../utils/Colors';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import {useRenamedText} from '../../../../Hooks/usePageNames';

const CurrentMembers = ({navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const themeColors = useThemeColors();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();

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
          inputStyle={{fontFamily: theme.fontFamily.medium}}
          borderBottomWidth={2}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
          iconColor={themeColors.bodyText}
        />
      </View>

      <View style={{paddingVertical: 4, paddingHorizontal: 10}}>
        <Text style={styles.currentMemText(fontSize)}>
          {rt('Current members in work order:')}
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
    fontFamily: theme.fontFamily.base,
    fontWeight: '400',
    fontSize: theme.fontSize.sm,
    lineHeight: 16,
    color: '#3A3D41',
  }),
  currentMemText: fontSize => ({
    fontFamily: theme.fontFamily.base,
    fontWeight: '700',
    fontSize: theme.fontSize.sm,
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
    height: scaleIconBox(28),
    width: scaleIconBox(28),
  }),

  addcust: {
    flex: 1,
    marginTop: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addcustText: fontSize => ({
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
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
    width: scaleIconBox(40),
    height: scaleIconBox(40),
  }),

  nameText: fontSize => ({
    fontSize: theme.fontSize.md,
    paddingHorizontal: 10,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  }),
});

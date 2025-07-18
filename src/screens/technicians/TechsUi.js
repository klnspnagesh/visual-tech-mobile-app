import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity } from 'react-native';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import { Varaitions, WINDOWHEIGHT, WINDOWWIDTH } from '../../utils/constants';
import Colors from '../../utils/Colors';
import { useFontSize } from '../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import UserAvatar from 'react-native-user-avatar';

const CHAT_USER = require('../../assets/Images/UserCircle.png');
const TechsUi = ({ it, handlerClick }) => {
  const { fontSize, iconSize } = useFontSize();
  const [checked, setChecked] = React.useState(it.checked);
  const handleCheckboxPress = () => {
    handlerClick(it, !checked);
    setChecked(!checked);
  };

  React.useEffect(() => {
    setChecked(it?.checked ? it.checked : false);
  }, [it?.checked]);
  React.useEffect(() => {
    handlerClick(it, it.checked);
  }, []);
  return (
    <TouchableOpacity onPress={handleCheckboxPress} style={styles.main}>
      <View style={styles.second}>
        <View style={styles.imageText}>
          {/* <UserAvatar size={30} name={it?.name} bgColor="gray" /> */}
          <View style={{ height: 40, width: 40, justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <UserAvatar
                size={30}
                name={it?.name}
                bgColor="#dddddd"
                textColor="black"
                style={{ marginRight: 3 }}
              />

            </View>
          </View>
          <Text style={styles.nameText(fontSize)}>{it?.name}</Text>
        </View>
        <View>
          <Icon
            name={checked ? 'checkbox-outline' : 'square-outline'} // Toggle icon based
            size={24}
            color={checked ? 'green' : 'grey'}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default TechsUi;

const styles = StyleSheet.create({
  main: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  second: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  imageText: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    paddingHorizontal: 10,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  imageline: iconSize => ({
    width: increaseIconSize(40, iconSize),
    height: increaseIconSize(40, iconSize),
  }),
  secondView: orientation => ({
    flexDirection: 'row',
    width: orientation === Varaitions.LANDSCAPE ? WINDOWHEIGHT : WINDOWWIDTH,
    paddingHorizontal: 10,
    paddingVertical: 4,
  }),
  addcust: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 95) / 100
        : (WINDOWWIDTH * 90) / 100,
    marginTop: 1,
    justifyContent: 'center',
    alignItems: 'center',
  }),
  addcustText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  borderLine: {
    borderWidth: 0.7,
    borderColor: Colors.black,
  },
  loaderView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.gray,
  }),
  noResultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
});

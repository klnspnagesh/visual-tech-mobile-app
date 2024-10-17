import React from 'react';
import {StyleSheet, Text, View, Image, TouchableOpacity} from 'react-native';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
  alignProps,
} from '../../utils/Values';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import {HandleModeChange} from '../../utils/OrientationChange';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {deleteWoAssignment} from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';

const EMAIL_ICON = require('../../assets/Images/Backimg.png');
const CHAT_USER = require('../../assets/Images/UserCircle.png');
const TechsUi = ({it, handlerClick}) => {
  const {fontSize, iconSize} = useFontSize();
  const [checked, setChecked] = React.useState(false);
  // console.log(it, 'skjhfksd');
  const orientation = HandleModeChange();

  const handleCheckboxPress = async it => {
    console.log(it, 'linekjdsdshkjh');

    handlerClick(it, !checked);
    // setselectedTechs(techArr);
    setChecked(!checked); // Toggle checkbox state
  };

  React.useEffect(() => {
    // handlerClick(it, it.checked);
    setChecked(it?.checked ? it.checked : false);
  }, [it?.checked]);

  React.useEffect(() => {
    handlerClick(it, it.checked);
  }, []);

  return (
    <TouchableOpacity
      onPress={() => handleCheckboxPress(it)}
      style={styles.main}>
      <View style={styles.second}>
        <View style={styles.imageText}>
          <Image source={CHAT_USER} style={styles.imageline(iconSize)} />
          <Text style={styles.nameText(fontSize)}>{it?.name}</Text>
        </View>
        <View>
          <Icon
            name={checked ? 'checkbox-outline' : 'square-outline'} // Toggle icon based on checked state
            size={24}
            color={checked ? 'green' : 'grey'}
          />
        </View>
      </View>
      {/* </TouchableOpacity> */}
      {/* </View> */}
    </TouchableOpacity>
  );
};

export default TechsUi;

const styles = StyleSheet.create({
  main: {
    // paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',

    // marginTop: 10,
  },
  second: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    // backgroundColor: 'orange',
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

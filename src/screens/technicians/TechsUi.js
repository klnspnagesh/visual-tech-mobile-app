import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { useFontSize } from '../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import UserAvatar from 'react-native-user-avatar';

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
          <View style={styles.image}>
            <View style={styles.pinView}>
              <UserAvatar
                size={30}
                name={it?.name}
                bgColor={Colors.tochableColor}
                textColor={Colors.black}
                style={{ marginRight: 3 }}
              />

            </View>
          </View>
          <Text style={styles.nameText(fontSize)}>{it?.name}</Text>
        </View>
        <View>
          <Icon
            name={checked ? 'checkbox-outline' : 'square-outline'} 
            size={24}
            color={checked ? Colors.green : Colors.gray3}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default TechsUi;

const styles = StyleSheet.create({
  main: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  image:{ height: 40, width: 40, justifyContent: JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER },
  pinView:{ flexDirection: FlexProps.DIRECTIONROW, alignItems: alignProps.ITEMSCENTER },
  second: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
  },
  imageText: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  nameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    paddingHorizontal: 10,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),



});

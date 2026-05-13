import React, { useEffect } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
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
import { Avatar } from 'react-native-paper';

const getInitials = name =>
  name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '';

const TechsUi = ({ it, handlerClick }) => {
  const { fontSize, iconSize } = useFontSize();
  const [checked, setChecked] = React.useState(it.checked);
  const handleCheckboxPress = () => {
    handlerClick(it, !checked);
    setChecked(!checked);
  };

useEffect(() => {
    setChecked(it?.checked ? it.checked : false);
  }, [it?.checked]);
useEffect(() => {
    handlerClick(it, it.checked);
  }, []);
  return (
    <Pressable onPress={handleCheckboxPress} style={styles.main}>
      <View style={styles.second}>
        <View style={styles.imageText}>
          <View style={styles.image}>
            <View style={styles.pinView}>
              <Avatar.Text
                size={35}
                label={getInitials(it?.name)}
                style={{ backgroundColor: Colors.tochableColor, marginRight: 3 }}
                labelStyle={{ color: Colors.black }}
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
    </Pressable>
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

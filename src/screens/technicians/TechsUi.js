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
import { technicians_test_ids } from '../../utils/AutomationTestId';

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
    <Pressable
      testID={technicians_test_ids.techs_ui_item(it?.technician_id ?? it?.technician_code)}
      accessible={true}
      accessibilityLabel={technicians_test_ids.techs_ui_item(it?.technician_id ?? it?.technician_code)}
      onPress={handleCheckboxPress}
      style={styles.main}>
      <View style={styles.imageText}>
        <Avatar.Text
          size={35}
          label={getInitials(it?.name)}
          style={{ backgroundColor: Colors.tochableColor }}
          labelStyle={{ color: Colors.black }}
        />
        <View style={styles.textColumn}>
          <Text style={styles.nameText(fontSize)} numberOfLines={1}>{it?.name}</Text>
          <Text style={styles.codeText(fontSize)}>{it?.technician_code}</Text>
        </View>
      </View>
      <Icon
        name={checked ? 'checkbox-outline' : 'square-outline'}
        size={24}
        color={checked ? Colors.green : Colors.gray3}
      />
    </Pressable>
  );
};

export default TechsUi;

const styles = StyleSheet.create({
  main: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  imageText: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    gap: 10,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'column',
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  nameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  codeText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray3,
    marginTop: 2,
  }),
});

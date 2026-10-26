import React, { useEffect } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import {theme} from '../../theme';
import {
  alignProps,
  FlexProps,
  JustifyContentProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { useFontSize } from '../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import Avatar from '../../components/atoms/Avatar';
import { technicians_test_ids } from '../../utils/AutomationTestId';

const getInitials = name =>
  name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '';

const TechsUi = ({ it, handlerClick }) => {
  const { fontSize } = useFontSize();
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
          size={25}
          label={getInitials(it?.name)}
          style={styles.avatar}
          labelStyle={styles.avatarLabel}
        />
        <View style={styles.textColumn}>
          <Text style={styles.nameText(fontSize)} numberOfLines={1}>{it?.name}</Text>
          <Text style={styles.codeText(fontSize)}>{it?.technician_code}</Text>
        </View>
      </View>
      <Icon
        name={checked ? 'checkbox-outline' : 'square-outline'}
        size={theme.iconSize.base}
        color={checked ? Colors.green : Colors.gray3}
      />
    </Pressable>
  );
};

export default TechsUi;

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: Colors.tochableColor,
    height: 30, 
    width: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',  
  },
  avatarLabel: {
    color: Colors.black,
  },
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
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  }),
  codeText: fontSize => ({
    fontSize: theme.fontSize.xxs,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray3,
    marginTop: 2,
  }),
});

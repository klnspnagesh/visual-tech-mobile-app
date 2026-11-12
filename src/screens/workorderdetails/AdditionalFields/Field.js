import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  FlexProps,
} from '../../../utils/Values';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import { scale } from '../../../utils/Responsive';

const Field = ({field}) => {
  const {fontSize} = useFontSize();
  let orientation = HandleModeChange();
  if (!field.name) {
    return null;
  }

  const formatViewDate = dateStr => {
    if (!dateStr) return 'Select Date';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${month}/${day}/${year}`;
    }
    return dateStr;
  };

  return (
    <View style={styles.autoLayout(orientation)}>
      {field?.additional === true && field?.view === true && (
         field?.value?.trim() !== '' &&
        <View
          style={{
            flexDirection: 'row',
            flex: 1,
          }}>
            <View style={styles.extraField(orientation)}>
              <Text style={styles.label(fontSize)}>
                {field.name}{' '} :
              </Text>

              <Text
                style={styles.value(orientation, fontSize)}
                numberOfLines={0}
              >
                {field?.control_type === 'Date'
                  ? formatViewDate(field?.value)
                  : field?.value}
              </Text>
            </View>
        
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  autoLayout: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
  }),
  extraField: orientation => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  width: '100%',
  // padding:scale(4),
  paddingVertical:scale(2),
  paddingHorizontal:
    orientation === Varaitions.LANDSCAPE
      ? (WINDOWHEIGHT * 2) / 100
      : (WINDOWWIDTH * 4) / 100,
}),
label: fontSize => ({
  fontFamily: theme.fontFamily.regular,
  fontSize: theme.fontSize.md,
  color: Colors.black,
  marginRight: 5,

  // stays in same line always
  flexShrink: 0,
  // ...unless the name alone is wider than the row (large text).
  maxWidth: '100%',
}),

value: (orientation, fontSize) => ({
  fontFamily: theme.fontFamily.regular,
  fontWeight: theme.fontWeight.medium,
  fontSize: theme.fontSize.md,
  color: Colors.black,
  // allow wrapping
  flexShrink: 1,
  maxWidth: '100%',
}),
});

export default Field;

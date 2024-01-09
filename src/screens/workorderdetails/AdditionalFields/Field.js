import React from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
// import {WINDOWWIDTH} from '../../../utils/constants';
// import Colors from '../../../utils/Colors';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { SearchDimensions,CustModal } from '../../../utils/Values';
import {WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  JustifyContentProps,
  alignProps,
} from '../../../utils/Values';

const Field = ({field}) => {
  // const [keyFieldValue, setKeyFieldValue] = React.useState(field?.value);
  let orientation = HandleModeChange();
  const handleKeyFieldValChange = text => {
    // setKeyFieldValue(text);
  };

  return (
    <View style={styles.autoLayout}>
      <View style={styles.extraField}>
        <Text style={styles.subTitle} numberOfLines={3}>
          {field?.name}
        </Text>
      </View>
      <View style={styles.selfTextField}>
        <TextInput
          style={styles.keyFieldInput}
          placeholder="No value here..."
          placeholderTextColor="#CCCCCC"
          onChangeText={handleKeyFieldValChange}
          value={field?.value}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  autoLayout: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    width: (WINDOWWIDTH * 98) / 100,
    height: 40,
  },
  extraField: {
    width: SearchDimensions.WIDTHORIENTATION,
    height: 64,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: '400',
    fontSize: 14,
    display: 'flex',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    letterSpacing: 0.01,
    color: '#585A5B',
  },
  selfTextField: {
    display: 'flex',
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    gap: 10,
    width: 200,
    height: 33,
    backgroundColor: Colors.AddFields,
    borderRadius: 5,
  },

  keyFieldInput: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: '500',
    fontSize: 12,
    borderRadius: 5,
    letterSpacing: 0.01,
    width: (WINDOWWIDTH * 50) / 100,
    height: 33,
    padding: 7,
  },
  subTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 14,
    color: Colors.details,
  },
});

export default Field;

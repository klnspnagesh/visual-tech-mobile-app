import React, {useState} from 'react';
import {Text, TouchableOpacity, StyleSheet, View} from 'react-native';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../../../utils/Values';
import Colors, {getContrastTextColor} from '../../../../utils/Colors';
import {EMPTY} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';

const TagItems = ({it, handlerLongClick}) => {
  console.log(it, 'testing>>>>>>>>>>>');
  const {fontSize} = useFontSize();
  const [isClicked, setIsClicked] = useState(false);

  const handleTextClick = () => {
    setIsClicked(!isClicked);
  };

  const bgColor = it?.color || Colors.TXTINPT;
  console.log(bgColor, 'finallllll>>>>');
  const textColor = getContrastTextColor(bgColor);
  return (
    <TouchableOpacity
      onPress={handleTextClick}
      onLongPress={() => handlerLongClick(it)}
      style={styles.touchableOpacity}>
      <View style={[styles.itemView, {backgroundColor: bgColor}]}>
        <Text style={styles.itemText(fontSize, textColor)}>
          {it?.name || it?.tag_data || EMPTY}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchableOpacity: {
    marginTop: 3,
    marginLeft: 5,
  },
  itemView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 5,
    paddingVertical: 2,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderRadius: 4,
    flexWrap: 'wrap',
    backgroundColor: Colors.TXTINPT,
  },
  itemText: (fontSize, textColor) => ({
    marginLeft: 3,
    color: textColor,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
  }),
  iconView: {
    marginLeft: 2,
  },
});

export default TagItems;

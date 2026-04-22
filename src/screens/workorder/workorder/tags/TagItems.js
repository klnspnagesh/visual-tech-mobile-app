import React, {useState} from 'react';
import {Text,  StyleSheet, View,Pressable} from 'react-native';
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
import { scale } from '../../../../utils/Responsive';

const TagItems = ({it, handlerLongClick}) => {
  const {fontSize} = useFontSize();
  const [isClicked, setIsClicked] = useState(false);

  const handleTextClick = () => {
    setIsClicked(!isClicked);
  };

  const bgColor = it?.color || Colors.TXTINPT;

  const textColor = getContrastTextColor(bgColor);
  return (
    <Pressable
      onPress={handleTextClick}
      onLongPress={() => handlerLongClick(it)}
      style={styles.touchableOpacity}>
      <View style={[styles.itemView, {backgroundColor: bgColor}]}>
        <Text style={styles.itemText(fontSize, textColor)}>
          {it?.name || it?.tag_data || EMPTY}
        </Text>
      </View>
    </Pressable>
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
    // marginLeft: 3,
    color: textColor,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    paddingVertical:scale(2)
  }),
  iconView: {
    marginLeft: 2,
  },
});

export default TagItems;

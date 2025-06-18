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
import Colors from '../../../../utils/Colors';
import {EMPTY} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';

const TagItems = ({it, item, handlerClick, handlerLongClick}) => {
  const {fontSize} = useFontSize();
  const [isClicked, setIsClicked] = useState(false);

  const handleTextClick = () => {
    setIsClicked(!isClicked);
  };

  return (
    <TouchableOpacity
      onPress={handleTextClick}
      onLongPress={() => handlerLongClick(it)}
      style={styles.touchableOpacity}
      // key={it?.tag_id || it?.id}
      >
      <View style={[styles.itemView]}>
        <Text style={styles.itemText(fontSize)}>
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
    flexWrap: 'wrap', // Allows the content to wrap
    backgroundColor: Colors.TXTINPT,
    // borderWidth: 0.5,
    // borderColor: 'gray',
  },
  itemText: fontSize => ({
    marginLeft: 3,
    // padding: 4,
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
  }),
  iconView: {
    marginLeft: 2,
  },
});

export default TagItems;

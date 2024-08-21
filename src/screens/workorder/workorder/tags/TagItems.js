import React, {useState} from 'react';
import {Text, TouchableOpacity, StyleSheet, View} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FlexProps,
  FontsValues,
  IconNames,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {EMPTY} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';

const TagItems = ({it, item, handlerClick, handlerLongClick}) => {
  const {fontSize, iconSize} = useFontSize();
  const [isClicked, setIsClicked] = useState(false);

  const handleTextClick = () => {
    setIsClicked(!isClicked);
  };

  return (
    <TouchableOpacity
      onPress={handleTextClick}
      onLongPress={() => handlerLongClick(it)}
      // onPress={() => handlerClick(it, item.id)}
      style={styles.touchableOpacity}
      key={it.tag_id || it.id}>
      <View style={[styles.itemView, {backgroundColor: it.color}]}>
        {/* <TouchableOpacity
          onPress={handleTextClick}
          onLongPress={() => handlerLongClick(it)}> */}
        <Text style={styles.itemText(fontSize)}>
          {it.name || it.tag_data || EMPTY}
        </Text>
        {/* </TouchableOpacity> */}

        {/* {isClicked && (
          <TouchableOpacity onPress={() => handlerLongClick(it)}>
            <View style={styles.iconView}>
              <Icon
                name={IconNames.TRASH}
                size={increaseIconSize(IconSizes.SEMISMALL, iconSize)}
                color={Colors.INWHITE}
              />
            </View>
          </TouchableOpacity>
        )} */}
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
  },
  itemText: fontSize => ({
    marginLeft: 2,
    color: Colors.INWHITE,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),
  iconView: {
    marginLeft: 2,
  },
});

export default TagItems;

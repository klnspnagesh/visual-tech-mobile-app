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
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {WINDOWWIDTH} from '../../../../utils/constants';

const TagItems = ({it, item, handlerClick, handlerLongClick}) => {
  const [isClicked, setIsClicked] = useState(false);
  const handleTextClick = () => {
    setIsClicked(!isClicked);
  };

  return (
    <TouchableOpacity
      onPress={() => handlerClick(it, item.id)}
      style={styles.tuchOpa}
      key={it.id}>
      <View style={[styles.itemView, {backgroundColor: it.color}]}>
        <TouchableOpacity
          onPress={handleTextClick}
          onLongPress={() => handlerClick(it, item.id)}>
          <Text style={styles.itemText}>
            {it.name && it.name.length > 8
              ? it.name.substring(0, 15)
              : it.name || 'Empty'}
          </Text>
        </TouchableOpacity>

        {isClicked && (
          <TouchableOpacity onPress={() => handlerLongClick(it)}>
            <View style={styles.iconView}>
              <Icon
                name={IconNames.TRASH}
                size={IconSizes.SEMISMALL}
                color={Colors.INWHITE}
              />
            </View>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tuchOpa: {marginTop: 3, marginLeft: 5},
  itemView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 5,
    paddingVertical: 2,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    height: 25,
    borderRadius: 4,
  },
  itemText: {
    marginLeft: 2,
    color: Colors.INWHITE,
    width: (WINDOWWIDTH * 10) / 100,
    fontSize: FontsValues.SMALL,
  },
  iconView: {marginLeft: 2},
});

export default TagItems;

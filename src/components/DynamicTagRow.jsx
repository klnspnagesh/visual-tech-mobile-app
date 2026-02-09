import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import TagItems from '../screens/workorder/workorder/tags/TagItems';

const DynamicTagRow = ({
  tags = [],
  expanded,
  setExpanded,
  onLongPressTag,
  containerStyle,
  iconStyle,
  orientationKey,
}) => {
  const [containerWidth, setContainerWidth] = useState(0);
  const [collapsedContentWidth, setCollapsedContentWidth] = useState(0);

  /**
   * SINGLE SOURCE OF TRUTH
   * Expansion is valid ONLY if collapsed row overflows
   */
  const canExpand = collapsedContentWidth > containerWidth;

  /**
   * Auto-collapse when expansion becomes invalid
   */
  useEffect(() => {
    if (expanded && !canExpand) {
      setExpanded(false);
    }
  }, [expanded, canExpand, setExpanded]);

  return (
    <View
      style={[{ width: '100%' }, containerStyle]}
      onLayout={e => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {/* -------------------------------
          VISIBLE TAGS
      -------------------------------- */}
      <View
        style={{
          flexDirection: expanded ? 'column' : 'row',
        }}
      >
        <ScrollView
          horizontal={!expanded}
          showsHorizontalScrollIndicator={false}
          style={{ width: expanded ? 'auto' : '80%' }}
        >
          <View
            key={orientationKey}
            style={{
              flexDirection: 'row',
              flexWrap: expanded ? 'wrap' : 'nowrap',
            }}
          >
            {tags?.map(it => (
              <TagItems
                key={it.id}
                it={it}
                handlerLongClick={onLongPressTag}
              />
            ))}

            {/* UP ARROW */}
            {expanded && canExpand && (
              <Pressable
                onPress={() => setExpanded(false)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={{ marginLeft: 6, alignSelf: 'flex-end' }}
              >
                <Icon
                  name={Strings.UPARROW}
                  size={18}
                  color={Colors.black2}
                />
              </Pressable>
            )}
          </View>
        </ScrollView>

        {/* ELLIPSIS */}
        {!expanded && canExpand && (
          <Pressable
            onPress={() => setExpanded(true)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={iconStyle}
          >
            <Icon
              name="ellipsis-horizontal"
              size={18}
              color="#555"
            />
          </Pressable>
        )}
      </View>

      {/* -------------------------------
          HIDDEN MEASUREMENT ROW
          (collapsed, nowrap, always accurate)
      -------------------------------- */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          opacity: 0,
          zIndex: -1,
          flexDirection: 'row',
          flexWrap: 'nowrap',
        }}
        onLayout={e => {
          setCollapsedContentWidth(e.nativeEvent.layout.width);
        }}
      >
        {tags?.map(it => (
          <TagItems
            key={`measure-${it.id}`}
            it={it}
            handlerLongClick={onLongPressTag}
          />
        ))}
      </View>
    </View>
  );
};

export default DynamicTagRow;
 
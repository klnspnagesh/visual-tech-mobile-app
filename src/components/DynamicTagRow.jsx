import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import TagItems from '../screens/workorder/workorder/tags/TagItems';

const DynamicTagRow = ({
  tags,
  expanded,
  setExpanded,
  onLongPressTag,
  containerStyle,
  iconStyle,
  orientationKey,
}) => {
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [showDots, setShowDots] = useState(false);

useEffect(() => {
  if (!containerWidth || !contentWidth) return;

  if (!expanded) {
    setShowDots(contentWidth > containerWidth);
  }
}, [containerWidth, contentWidth, expanded, orientationKey]);

  return (
    <View
      style={[
        {
          width: '100%',
          flexDirection: !expanded ? 'row' : 'column',
        },
        containerStyle,
      ]}
      onLayout={e => {
        setContainerWidth(e.nativeEvent.layout.width);
      }}
    >
      <ScrollView
        horizontal={!expanded}
        showsHorizontalScrollIndicator={false}
        style={{ width: !expanded ? '80%' : 'auto' }}
        // ✅ THIS IS THE KEY FIX
        onContentSizeChange={w => {
          setContentWidth(w);
        }}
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

          {/* Collapse arrow */}
          {expanded && (
            <Pressable
              onPress={() => setExpanded(false)}
              hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
              style={{ marginLeft: 2, alignSelf: 'flex-end' }}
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

      {/* Ellipsis */}
      {!expanded && showDots && (
        <Pressable
          onPress={() => setExpanded(true)}
          hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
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
  );
};

export default DynamicTagRow;

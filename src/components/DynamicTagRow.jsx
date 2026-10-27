import React, { useState, useEffect } from 'react';
import {theme} from '../theme';
import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import TagItems from '../screens/workorder/workorder/tags/TagItems';
import { reusable_component_test_ids } from '../utils/AutomationTestId';

const DynamicTagRow = ({
  tags = [],
  expanded,
  setExpanded,
  onLongPressTag,
  containerStyle,
  iconStyle,
  orientationKey,
  leadingComponent, // ADD TAG button passed from parent
  instanceId = 'default',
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
      style={[styles.container, containerStyle]}
      onLayout={e => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {/* -------------------------------
          VISIBLE TAGS
      -------------------------------- */}
      <View
        style={[
          styles.rowBase,
          expanded ? styles.rowExpanded : styles.rowCollapsed,
        ]}
      >
        <ScrollView
          horizontal={!expanded}
          bounces={false}
          showsHorizontalScrollIndicator={false}
          style={expanded ? styles.scrollExpanded : styles.scrollCollapsed}
        >
          <View
            key={orientationKey}
            style={[
              styles.tagsContainer,
              expanded ? styles.wrap : styles.noWrap,
            ]}
          >
            {/* ADD TAG button rendered as first item in the same row */}
            {leadingComponent}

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
                testID={reusable_component_test_ids.dynamic_tag_row_up_arrow(instanceId)}
                accessible={true}
                accessibilityLabel={reusable_component_test_ids.dynamic_tag_row_up_arrow(instanceId)}
                onPress={() => setExpanded(false)}
                hitSlop={styles.hitSlop}
                style={styles.upArrow}
              >
                <Icon
                  name={Strings.UPARROW}
                  size={theme.iconSize.px18}
                  color={Colors.black2}
                />
              </Pressable>
            )}
          </View>
        </ScrollView>

        {/* ELLIPSIS */}
        {!expanded && canExpand && (
          <Pressable
            testID={reusable_component_test_ids.dynamic_tag_row_ellipsis(instanceId)}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.dynamic_tag_row_ellipsis(instanceId)}
            onPress={() => setExpanded(true)}
            hitSlop={styles.hitSlop}
            style={iconStyle}
          >
            <Icon
              name="ellipsis-horizontal"
              size={theme.iconSize.px18}
              color="#555"
            />
          </Pressable>
        )}
      </View>

      {/* -------------------------------
          HIDDEN MEASUREMENT ROW
          Includes leadingComponent so overflow
          detection accounts for its width too
      -------------------------------- */}
      <View
        pointerEvents="none"
        style={styles.hiddenMeasureRow}
        onLayout={e =>
          setCollapsedContentWidth(e.nativeEvent.layout.width)
        }
      >
        {/* Include leadingComponent in measurement so width calc is accurate.
            Cloned with a suffixed testID/accessibilityLabel so it never collides
            with the visible leadingComponent's identifier in the accessibility tree. */}
        {leadingComponent &&
          React.cloneElement(leadingComponent, {
            testID: leadingComponent.props?.testID
              ? `${leadingComponent.props.testID}_measure`
              : undefined,
            accessibilityLabel: leadingComponent.props?.accessibilityLabel
              ? `${leadingComponent.props.accessibilityLabel}_measure`
              : undefined,
          })}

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

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  rowBase: {
    flexDirection: 'row',
  },

  rowExpanded: {
    flexDirection: 'column',
  },

  rowCollapsed: {
    flexDirection: 'row',
  },

  scrollExpanded: {
    width: 'auto',
  },

  scrollCollapsed: {
    width: '80%',
  },

  tagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  wrap: {
    flexWrap: 'wrap',
    rowGap: 6,
  },

  noWrap: {
    flexWrap: 'nowrap',
  },

  upArrow: {
    marginLeft: 6,
    alignSelf: 'flex-end',
  },

  hitSlop: {
    top: 6,
    bottom: 6,
    left: 6,
    right: 6,
  },

  hiddenMeasureRow: {
    position: 'absolute',
    opacity: 0,
    zIndex: -1,
    flexDirection: 'row',
    flexWrap: 'nowrap',
  },
});

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Pressable,
  Text,
  StyleSheet,
  Animated,
} from 'react-native';
import Colors from '../utils/Colors';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import WfWrenchIcon from '../assets/Images/WfWrench.svg';
import WrenchOutLineIcon from '../assets/Images/WrenchOutline.svg';
import MediaIcon from '../assets/Images/bookOutline.svg';
import ManualsIcon from '../assets/Images/Manuals.svg';
import RegistryActive from "../assets/Images/RegistryActive.svg";
import RegistryInActive from "../assets/Images/RegistryInActive.svg";
import { scale,moderateScale,responsiveFont,isTablet } from '../utils/Responsive';
import {theme, BodySurface, SvgTint, useThemeColors} from '../theme';
import { useNodeText } from '../Hooks/usePageNames';

const ICONS = {
  details: [FileIcon, FileOutlineIcon],
  workflow: [WfWrenchIcon, WrenchOutLineIcon],
  media: [ManualsIcon, MediaIcon],
  registry: [RegistryActive, RegistryInActive],
};

const CustomTabBar = ({ navigationState, jumpTo, iconProps, isLargeScreen, tabTestID }) => {

  const translateX = useRef(new Animated.Value(0)).current;
  const [tabWidth, setTabWidth] = useState(0);
  // The active tab is the active nav state: the tenant's tertiary colour, as
  // on web.
  const themeColors = useThemeColors();
  // Tab titles stay the built-in text for matching; renamed pages show here.
  // A route's labelPath (its permission node) shows that node's own name when
  // set (e.g. "Images" for mediaCenter); otherwise the title with page renames.
  const nt = useNodeText();

  const onLayout = (e) => {
    const width = e.nativeEvent.layout.width;
    const newTabWidth = width / navigationState.routes.length;

    if (newTabWidth !== tabWidth) {
      setTabWidth(newTabWidth);
    }
  };

  // 🔥 animate underline
  useEffect(() => {
    if (!tabWidth) return;

    Animated.spring(translateX, {
      toValue: navigationState.index * tabWidth,
      useNativeDriver: true,
    }).start();
  }, [navigationState.index, tabWidth]);

  return (
    // The bar sits on the tenant's body colour, as web.
    <View onLayout={onLayout} style={[styles.container, { backgroundColor: themeColors.body }]}>
    <BodySurface>

      {tabWidth > 0 && (
        <Animated.View
          style={[
            styles.indicator,
            {
              backgroundColor: themeColors.tertiaryTabInk,
              width: tabWidth,
              transform: [{ translateX }],
            },
          ]}
        />
      )}

      {navigationState.routes.map((route, index) => {
        const focused = navigationState.index === index;
        const [ActiveIcon, InactiveIcon] = ICONS[route.key];
        const Icon = focused ? ActiveIcon : InactiveIcon;

        return (
          <Pressable
            key={route.key}
            testID={tabTestID?.(route.key)}
            onPress={() => jumpTo(route.key)}
            style={[
              styles.item,
              isLargeScreen && styles.landscapeItem,
            ]}
          >
            {focused ? (
              // OLD: <SvgTint color={themeColors.tertiary} ...>
              <SvgTint color={themeColors.tertiaryTabInk} surface={themeColors.body}>
                <Icon {...iconProps} />
              </SvgTint>
            ) : (
              <Icon {...iconProps} />
            )}
            {/* A tab gets a quarter of the bar. The label follows the device
                font size only so far, so all four stay one size and
                "Workflows" still fits; shrink-to-fit is the fallback for
                the largest in-app step. */}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={[
                styles.label,
                // { color: focused ? '#050709' : '#ccc' },
                // The active label takes the active icon's colour.
                // OLD: { color: focused ? themeColors.tertiary : '#ccc' },
                { color: focused ? themeColors.tertiaryTabInk : '#ccc' },
              ]}
            >
              {nt(route.labelPath, route.title)}
            </Text>
          </Pressable>
        );
      })}

    </BodySurface>
    </View>
  );
};

export default React.memo(CustomTabBar);

// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    position: 'relative',
    // paddingVertical: scale(2),
    // padding:scale(4)
  },

  item: {
    flex: 1,
    // paddingVertical: scale(2),
    alignItems: 'center',
    justifyContent: 'center',
        padding:scale(4)
  },

  landscapeItem: {
    flexDirection: 'row',
    columnGap: scale(2),

  },

  label: {
    fontSize: theme.fontSize.base,
    fontFamily:theme.fontFamily.bold,
    marginTop:scale(2)
    // fontWeight: '700',
    // fontFamily: 'Roboto',
    // marginTop: scale(2),
    // padding:scale(4)
  },

  indicator: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    backgroundColor: Colors.LibText,
  },
});

import React, {createContext, useContext} from 'react';
import {ActivityIndicator, Pressable, Text} from 'react-native';
import {SvgTint, buttonPaint, useThemeColors} from '../../theme';

/**
 * A hand-built button painted like web's buttons (.cmnbtn): the tenant's
 * button colour with its contrast text, and the tertiary colour while pressed
 * (theme/themeColors buttonPaint). A drop-in for <Pressable> on a button
 * that draws its own label and icon - the props are Pressable's.
 *
 * Inside it, .svg icons are repainted to the text colour, and <ButtonLabel> /
 * <ButtonSpinner> take that colour instead of the one they were given.
 * Use DynamicButton for a new button; this is for converting existing ones
 * without restructuring them (testIDs and layout stay as they were).
 */
const ButtonPaintContext = createContext(null);

/** { fill, text } of the ThemedPressable around this, or null outside one. */
export const useButtonPaint = () => useContext(ButtonPaintContext);

/** A Text in the button's text colour. */
export const ButtonLabel = ({style, ...props}) => {
  const paint = useButtonPaint();
  return <Text {...props} style={[style, paint && {color: paint.text}]} />;
};

/** An ActivityIndicator in the button's text colour. */
export const ButtonSpinner = ({color, ...props}) => {
  const paint = useButtonPaint();
  return <ActivityIndicator {...props} color={paint ? paint.text : color} />;
};

const ThemedPressable = ({style, children, disabled, ...props}) => {
  const themeColors = useThemeColors();
  const paintFor = pressed => buttonPaint(themeColors, pressed && !disabled);

  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={({pressed}) => {
        const paint = paintFor(pressed);
        // The border takes the fill too, so the old grey outline never rings
        // the filled button and its size stays the same.
        return [style, {backgroundColor: paint.fill, borderColor: paint.fill}];
      }}>
      {({pressed}) => {
        const paint = paintFor(pressed);
        return (
          <ButtonPaintContext.Provider value={paint}>
            <SvgTint color={paint.text} surface={paint.fill}>
              {children}
            </SvgTint>
          </ButtonPaintContext.Provider>
        );
      }}
    </Pressable>
  );
};

export default ThemedPressable;

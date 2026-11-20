import React, {createContext, useContext} from 'react';
import {ActivityIndicator, Pressable, Text, View} from 'react-native';
import {Surface, SvgTint, buttonPaint, useThemeColors} from '../../theme';


const ButtonPaintContext = createContext(null);


export const useButtonPaint = () => useContext(ButtonPaintContext);


const fillStyle = paint => ({
  backgroundColor: paint.fill,
  borderColor: paint.fill,
  borderTopColor: paint.fill,
  borderRightColor: paint.fill,
  borderBottomColor: paint.fill,
  borderLeftColor: paint.fill,
});

/** The visible box of a `paintFace` ThemedPressable: a View in the button's fill. */
export const ButtonFace = ({style, ...props}) => {
  const paint = useButtonPaint();
  return <View {...props} style={[style, paint && fillStyle(paint)]} />;
};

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

const ThemedPressable = ({style, children, disabled, paintFace = false, ...props}) => {
  const themeColors = useThemeColors();
  const paintFor = pressed => buttonPaint(themeColors, pressed && !disabled);

  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={
        paintFace ? style : ({pressed}) => [style, fillStyle(paintFor(pressed))]
      }>
      {({pressed}) => {
        const paint = paintFor(pressed);
        return (
          <ButtonPaintContext.Provider value={paint}>
            {/* Its own surface: a body tint around it does not reach in. */}
            <Surface color={paint.fill}>
              <SvgTint color={paint.text} surface={paint.fill}>
                {children}
              </SvgTint>
            </Surface>
          </ButtonPaintContext.Provider>
        );
      }}
    </Pressable>
  );
};

export default ThemedPressable;

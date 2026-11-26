import React from 'react'
import {theme} from '../../theme';
import { StyleSheet, Text, View, Pressable, useWindowDimensions } from 'react-native'
import { passcodeKeyPad } from '../../utils/constants'

// Keys are 60pt with a 10pt margin on a normal phone, and come down with the
// screen height (to a 48pt floor) so the passcode screen fits a small phone
// without scrolling.
const KEY_MAX = 60;
const KEY_MIN = 48;
const KEY_HEIGHT_RATIO = 0.068;
const KEY_MARGIN_MAX = 10;
const KEY_MARGIN_MIN = 6;
const KEY_MARGIN_HEIGHT_RATIO = 0.011;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const PasscodeKeypad = ({onDigitPress, getTestID}) => {
   const {height} = useWindowDimensions();
   const keySize = Math.round(clamp(height * KEY_HEIGHT_RATIO, KEY_MIN, KEY_MAX));
   const keyMargin = Math.round(clamp(height * KEY_MARGIN_HEIGHT_RATIO, KEY_MARGIN_MIN, KEY_MARGIN_MAX));
   const keySizeStyle = React.useMemo(
     () => ({width: keySize, height: keySize, borderRadius: keySize / 2, margin: keyMargin}),
     [keySize, keyMargin],
   );
   return (
        <View style={styles.container}>
          {passcodeKeyPad.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.loopContainer}>
              {row.map((num, idx) => {
                const testID = getTestID ? getTestID(num) : undefined;
                return (
                  <Pressable
                    key={idx}
                    testID={testID}
                    accessible={!!testID}
                    accessibilityLabel={testID}
                    style={[styles.keyContainer, keySizeStyle]}
                    onPress={() => onDigitPress(num)}
                  >
                    {/* The key is a 48-60pt circle: the digit follows the
                        device font size only so far, or it outgrows the ring. */}
                    <Text maxFontSizeMultiplier={1.2} style={styles.keyValue}>{num}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      );
}

export default React.memo(PasscodeKeypad)

const styles = StyleSheet.create({
    container: {
        marginTop: 5
    },
    loopContainer: {
        flexDirection: 'row', 
        justifyContent: 'center' 
    },
    // Size, margin and radius come from keySizeStyle (screen height).
    keyContainer: {
        // width: 60,
        // height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        // margin: 10,
        backgroundColor: 'transparent', // No background color
        // borderRadius: 30,
        borderWidth: 2, // Add a border
        borderColor: 'gray', // Set border color
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    keyValue: { 
        fontSize: theme.fontSize.xxl, 
        color: '#000', 
        fontWeight: 'bold' 
    }

})
import React from 'react'
import {theme} from '../../theme';
import { StyleSheet, Text, View, Pressable } from 'react-native'
import { passcodeKeyPad } from '../../utils/constants'

const PasscodeKeypad = ({onDigitPress, getTestID}) => {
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
                    style={styles.keyContainer}
                    onPress={() => onDigitPress(num)}
                  >
                    {/* The key is a fixed 60pt circle: the digit follows the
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
    keyContainer: {
        width: 60,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        margin: 10,
        backgroundColor: 'transparent', // No background color
        borderRadius: 30,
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
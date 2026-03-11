import { StyleSheet, Text, View, TextInput, Alert, Pressable, TouchableWithoutFeedback, Platform } from 'react-native'
import React, { forwardRef } from 'react'
import Colors from '../utils/Colors';
import { FontsFamily, FontsValues } from '../utils/Values';
const CustomTextInputField = forwardRef((
    {
        placeholder,
        value,
        onChangeText,
        required = false,
        error = false,
        errorMessage = "",
        multiline = true,
        editable = true,
        rightIconRequire = false,
        LogoComponent,
        label,
        maxLength,
        keyboardType = 'default',
        errorBorder,
        preferancesVisibilty = true,
        testID,
        isDisabled = false,
        onLayout,
        onFocus,
         leftPrefix,
    }, ref) => {
    if (!preferancesVisibilty) {
        return null
    }
    const handlePress = () => {
        if (ref?.current) {
            ref.current.focus(); // focus the TextInput
        }
    }
    return (
        <View
            onLayout={onLayout}
            pointerEvents={isDisabled ? 'none' : 'auto'}
        >
           {label &&  <Text style={styles.labelText}>
                {label}: {required && <Text style={styles.requiredIconColor}>*</Text>}
            </Text> }
            {/* <TouchableWithoutFeedback onPress={handlePress}> */}
            <View style={styles.fieldBoxView(errorBorder, isDisabled)}>
                {leftPrefix && (  // <-- ADD THIS BLOCK
        <Text style={styles.prefixText}>{leftPrefix}</Text>
    )}
                <View style={styles.textContainer}>
                    <TextInput
                        ref={ref}
                        multiline={multiline}
                        value={value}
                        placeholder={placeholder}
                        onChangeText={onChangeText}
                        style={styles.inputText}
                        editable={editable}
                        placeholderTextColor={Colors.black}
                        maxLength={maxLength}
                        returnKeyType='done'
                        keyboardType={keyboardType}
                        testID={testID}
                        onFocus={onFocus}
                    />
                </View>
                {rightIconRequire && LogoComponent &&
                    <View style={styles.rightIconView}>
                        <LogoComponent />
                    </View>
                }
            </View>
            {/* </TouchableWithoutFeedback> */}
            {/* {error && <Text style={{ color: "#f00", fontSize: 12 }}>{errorMessage}</Text>} */}
        </View>
    )
})
 
 
export default CustomTextInputField;
const styles = StyleSheet.create({
    labelText: {
        fontFamily: FontsFamily.SOFIAPRO,
        letterSpacing: 0.5,
        color: Colors.black,
        fontSize: FontsValues.SEMIMEDIUM,
        marginVertical: 4,
        // paddingHorizontal: 8,
    },
    requiredIconColor: {
        color: "#f00"
    },
    fieldBoxView: (errorBorder, isDisabled) => ({
        flexDirection: "row",
        borderColor: errorBorder ? "#f00" : '#ccc',
        borderWidth: 1,
        borderRadius: 8,
        backgroundColor: isDisabled ? Colors.gray5 : '',
         minHeight: Platform.OS ==='ios' && 40,
                paddingTop:Platform.OS ==='ios' && 6,
                paddingVertical:Platform.OS ==='ios' &&10
    }),
    rightIconView: {
        alignSelf: 'center',
        marginRight: 12,
    },
    inputText: {
      paddingLeft: 8
    },
    textContainer: {
        flex: 1,
       
    },
    prefixText: {
    fontSize: 14,
    alignSelf: 'center',
    paddingLeft: 8,
    // paddingRight: 4,
    color: Colors.black,
},

})
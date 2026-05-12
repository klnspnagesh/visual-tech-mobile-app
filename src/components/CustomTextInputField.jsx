import { StyleSheet, Text, View, TextInput, Platform, Pressable } from 'react-native'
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
        onBlur,
         leftPrefix,
        valueLength,
        showCounter = false,
        WorkFlowCustomTextInput = false,
        maxLength: charLimit,
        onPress,
    }, ref) => {

    if (!preferancesVisibilty) return null;
    

const currentLength = value?.length > 0 ? value.length : 0;

const counterText =
    showCounter && currentLength > 0
        ? (valueLength
            ? valueLength
            : maxLength
                ? `${currentLength}/${maxLength}`
                : `${currentLength}`)
        : null;



    return (
        <View
            onLayout={onLayout}
            pointerEvents={isDisabled ? 'none' : 'auto'}
        >
           {label &&  <Text style={styles.labelText}>
                {label}: {required && <Text style={styles.requiredIconColor}>*</Text>}
            </Text>
            }
            <Pressable
                onPress={onPress}
                disabled={!onPress}
                style={styles.fieldBoxView(errorBorder, isDisabled, WorkFlowCustomTextInput)}>
                {leftPrefix && (  // <-- ADD THIS BLOCK
        <Text style={styles.prefixText}>{leftPrefix}</Text>
    )}
                <View   style={[
        WorkFlowCustomTextInput ?  styles.fullWidthContainer : styles.textContainer,
      ]}>
                    <TextInput
                        ref={ref}
                        multiline={multiline}
                        value={value}
                        placeholder={placeholder}
                        onChangeText={onChangeText}
                        style={styles.inputText}
                        editable={onPress ? false : editable}
                        placeholderTextColor={WorkFlowCustomTextInput ? '#CCCCCC' : Colors.black}
                        maxLength={maxLength}
                        // returnKeyType='done'
                        keyboardType={keyboardType}
                        testID={testID}
                        accessible={true}
                        accessibilityLabel={testID}
                        onFocus={onFocus}
                        onBlur={onBlur}
                    />
                </View>
                {rightIconRequire && LogoComponent &&
                    <View style={styles.rightIconView}>
                        <LogoComponent />
                    </View>
                }
                {counterText && (
                    <Text style={styles.counterInsideText}>
                        {counterText}
                    </Text>
                )}
            </Pressable>
            {charLimit && (value?.length ?? 0) >= charLimit && (
                <Text style={styles.charLimitWarning}>
                    Character limit exceeded ({charLimit} characters max)
                </Text>
            )}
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
    },
    requiredIconColor: {
        color: "#f00"
    },
    fieldBoxView: (errorBorder, isDisabled,WorkFlowCustomTextInput) => ({
        flexDirection: "row",
        borderColor: WorkFlowCustomTextInput
        ? Colors.bgColor
        : errorBorder
        ? "#f00"
        : "#ccc",
        borderWidth: 1,
        borderRadius: 8,
        backgroundColor: isDisabled ? Colors.gray5 : '',
        position: 'relative',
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
    fullWidthContainer:{
        width:'100%'
    },
    prefixText: {
    fontSize: 14,
    alignSelf: 'center',
    paddingLeft: 8,
    color: Colors.black,
},
    counterInsideText: {
        position: 'absolute',
        bottom: 4,
        right: 8,
        fontSize: 11,
        color: '#888',
        fontFamily: FontsFamily.SOFIAPRO,
    },
    charLimitWarning: {
        color: Colors.red,
        fontSize: FontsValues.FONTSIZE13,
        marginTop: 2,
        marginLeft: 4,
    },
});
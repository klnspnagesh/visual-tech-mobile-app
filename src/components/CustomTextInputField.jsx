import { StyleSheet, Text, View, TextInput, Platform, Pressable } from 'react-native'
import React, { forwardRef, useState } from 'react'
import Colors from '../utils/Colors';
import {theme} from '../theme';
import InputPlaceholder, { showsPlaceholderOverlay } from './atoms/InputPlaceholder';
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
    }, ref) => {

    const [hasTyped, setHasTyped] = useState(false);
    const [typedEmpty, setTypedEmpty] = useState(true);

    if (!preferancesVisibilty) return null;

    // See atoms/InputPlaceholder: Android wraps and clips a long single-line
    // placeholder at a large text size.
    const isEmpty = value === undefined || value === null ? typedEmpty : value === '';
    const showPlaceholderOverlay = showsPlaceholderOverlay({ placeholder, isEmpty, multiline });
    const placeholderColor = WorkFlowCustomTextInput ? '#CCCCCC' : Colors.black;
    const inputStyle = [styles.inputText, WorkFlowCustomTextInput && styles.workflowInputText];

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
            <View
                style={getFieldBoxStyle(errorBorder, isDisabled, WorkFlowCustomTextInput)}>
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
                        placeholder={showPlaceholderOverlay ? undefined : placeholder}
                        onChangeText={(text) => { setHasTyped(true); setTypedEmpty(!text); onChangeText(text); }}
                        style={inputStyle}
                        editable={editable}
                        placeholderTextColor={placeholderColor}
                        maxLength={maxLength}
                        // returnKeyType='done'
                        keyboardType={keyboardType}
                        testID={testID}
                        accessible={true}
                        accessibilityLabel={testID}
                        onFocus={onFocus}
                        onBlur={onBlur}
                    />
                    {showPlaceholderOverlay && (
                        <InputPlaceholder
                            text={placeholder}
                            style={inputStyle}
                            color={placeholderColor}
                        />
                    )}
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
            </View>
            {hasTyped && maxLength && (value?.length ?? 0) >= maxLength && (
                <Text style={styles.charLimitWarning}>
                    Character limit reached ({maxLength} characters max)
                </Text>
            )}
        </View>
    )
})

const getFieldBoxStyle = (errorBorder, isDisabled, WorkFlowCustomTextInput) => ({
    flexDirection: 'row',
    borderColor: WorkFlowCustomTextInput ? Colors.bgColor : errorBorder ? Colors.red : '#ccc',
    borderWidth: errorBorder ? 1.5 : 1,
    borderRadius: 8,
    backgroundColor: isDisabled ? Colors.gray5 : undefined,
    position: 'relative',
    ...(WorkFlowCustomTextInput
        ? { minHeight: 28 }
        : Platform.OS === 'ios' && { minHeight: 30,
            // paddingTop: 6,
            paddingVertical: 10, alignSelf:"center", }),
});

export default CustomTextInputField;
const styles = StyleSheet.create({
    labelText: {
        fontFamily: theme.fontFamily.regular,
        letterSpacing: 0.5,
        color: Colors.black,
        fontSize: theme.fontSize.base,
        marginVertical: 4,
    },
    requiredIconColor: {
        color: Colors.red,
    },
    rightIconView: {
        alignSelf: 'center',
        marginRight: 12,
    },
    inputText: {
      paddingLeft: 8,
       color: Colors.black,
    },
    workflowInputText: {
      minHeight: 28,
      paddingVertical: 4,
     color: Colors.black,
    },
    textContainer: {
        flex: 1,
    },
    fullWidthContainer:{
        width:'100%'
    },
    prefixText: {
    fontSize: theme.fontSize.sm,
    alignSelf: 'center',
    ...Platform.select({
        ios:{paddingTop:5}
    }),
    paddingLeft: 8,
    color: Colors.black,
},
    counterInsideText: {
        position: 'absolute',
        bottom: 4,
        right: 8,
        fontSize: theme.fontSize.px11,
        color: '#888',
        fontFamily: theme.fontFamily.regular,
    },
    charLimitWarning: {
        color: Colors.red,
        fontSize: theme.fontSize.px13,
        marginTop: 2,
        marginLeft: 4,
    },
});

import { StyleSheet, Text, View, TextInput, Alert, Pressable, TouchableWithoutFeedback } from 'react-native'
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
            style={{}}
            pointerEvents={isDisabled ? 'none' : 'auto'}
        >
            <Text style={styles.labelText}>{label}: {required && <Text style={{ color: "#f00" }}>*</Text>}</Text>
            {/* <TouchableWithoutFeedback onPress={handlePress}> */}
            <View style={{
                flexDirection: "row",
                borderColor: errorBorder ? "#f00" : '#ccc',
                borderWidth: 1,
                borderRadius: 8,
                backgroundColor: isDisabled ? Colors.gray5 : ''
            }}>
                <View style={{ flex: 1 }}>
                    <TextInput
                        ref={ref}
                        multiline={multiline}
                        value={value}
                        placeholder={placeholder}
                        onChangeText={onChangeText}
                        style={{
                            // textAlignVertical: 'top',
                            paddingLeft: 8,

                        }}
                        editable={editable}
                        placeholderTextColor={Colors.black}
                        maxLength={maxLength}
                        returnKeyType='done'
                        keyboardType={keyboardType}
                        testID={testID}
                    />
                </View>
                {rightIconRequire && LogoComponent &&
                    <View style={{
                        alignSelf: 'center',
                        marginRight: 12,
                        // position: 'absolute',
                        // right: 4,
                        // top: 4,
                    }}>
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
})
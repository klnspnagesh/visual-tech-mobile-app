import { StyleSheet, Text, View, TextInput, Alert, Pressable } from 'react-native'
import React, { forwardRef } from 'react'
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
        leftIconRequire = false,
        LogoComponent,
    }, ref) => {
        const handlePress = () => {
    if (ref?.current) {
      ref.current.focus(); // focus the TextInput
    }
  }
    return (
        <View style={{}}>
            <Text>Test Name: {required && <Text style={{ color: "#f00" }}>*</Text>}</Text>
            <Pressable style={{ flexDirection: "row", borderColor: error ? "#f00" : '#ccc', borderWidth: 1, borderRadius: 8 }}
            onPress={handlePress}
            >
                <View style={{ padding: 4 }}>
                    <TextInput
                        on
                        ref={ref}
                        multiline={multiline}
                        value={value}
                        placeholder={placeholder}
                        onChangeText={onChangeText}
                        style={{
                            textAlignVertical: 'top',
                            paddingRight: 20,

                        }}
                        editable={editable}
                    />
                </View>
                {leftIconRequire && LogoComponent &&
                    <View style={{
                        position: 'absolute',
                        right: 4,
                        top: 2,
                    }}>
                        <LogoComponent />
                    </View>
                }
            </Pressable>
            {error && <Text style={{ color: "#f00", fontSize: 12 }}>{errorMessage}</Text>}
        </View>
    )
})


export default CustomTextInputField;

const styles = StyleSheet.create({})
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import React, { useEffect, useState, memo } from 'react'
import Loginstyles from '../../screens/login/LoginStyles'
import Colors from '../../utils/Colors'
import Strings from '../../utils/Strings'
import { loadingMessages } from '../../utils/constants'
import { FontsFamily } from '../../utils/Values'

const DataLoadingScreen = ({ isLoading }) => {

    const [loadingTextIndex, setLoadingTextIndex] = useState(0);
    useEffect(() => {
        if (!isLoading) return; // exit early if not loading
        const interval = setInterval(() => {
            setLoadingTextIndex(prev => (prev + 1) % loadingMessages.length);
        }, 3000); // change text every 3 seconds
        return () => clearInterval(interval); // clean up on unmount or when isLoading changes
    }, [isLoading]);

    return (
        <View style={Loginstyles.overlay} pointerEvents="auto">
            <ActivityIndicator animating={true} size={48} color={Colors.blue7} />

            <Text style={Loginstyles.loadingTextt}>
                {loadingMessages[loadingTextIndex]}
            </Text>

            <View style={styles.overlayFooter}>
                <Text style={styles.overlayFooterText}>
                    {Strings.COPYRIGHT}
                </Text>
            </View>
        </View>
    )
}

export default memo(DataLoadingScreen)

const styles = StyleSheet.create({
    overlayFooter: {
        position: 'absolute',
        bottom: '8%',
        width: '100%',
        alignItems: 'center',
    },

    overlayFooterText: {
        textAlign: 'center',
        fontFamily: FontsFamily.SOFIAPROREGULAR,
        color: Colors.grey12,
        fontSize: 11,
    },
})
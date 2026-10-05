import React from 'react';
import { View, StyleSheet } from 'react-native';
import NetworkLogger from 'react-native-network-logger';
import Colors from './Colors';

const NetworkLogsScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <NetworkLogger
        title="Network Logs"
        onBack={navigation.goBack}
        navigation={navigation}
        theme={{ colors: { background: Colors.white, card: Colors.white } }}
      />
    </View>
  );
};

export default NetworkLogsScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
});

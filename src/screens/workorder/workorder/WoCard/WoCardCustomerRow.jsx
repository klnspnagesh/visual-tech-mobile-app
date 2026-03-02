import React from 'react';
import { View, Text } from 'react-native';
import styles from './WoCardStyles';

const WoCardCustomerRow = ({ customerName, status, bgColor, textColor }) => {
  return (
    <View style={styles.customerRow}>
      <Text numberOfLines={2} style={styles.customerText}>
        {customerName}
      </Text>

      <View style={[styles.statusBadge, { backgroundColor: bgColor }]}>
        <Text style={[styles.statusText, { color: textColor }]}>
          {status}
        </Text>
      </View>
    </View>
  );
};

export default React.memo(WoCardCustomerRow);
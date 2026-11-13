// The kiosk screens' own header bar. The app's DynamicHeader is not used: it
// carries work order actions (edit, add workflow, customer link) that must not
// be reachable while the customer holds the device. The top safe-area inset
// is already applied by the SafeAreaView at the app root (App.tsx).
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { theme } from '../../../theme';
import { HEADER_SCALE_LIMIT, ScaleLimit } from '../../../theme/ScaleLimit';
import { KIOSK_COLORS as C, kioskStyles as styles } from '../surveyKioskStyles';

export default function KioskHeader({ title, onClose, closeTestID, closeIcon = 'close' }) {
  return (
    <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
        {onClose && (
          <Pressable
            testID={closeTestID}
            accessible={true}
            accessibilityLabel={closeTestID}
            accessibilityRole="button"
            onPress={onClose}
            style={styles.iconButton}>
            <Icon name={closeIcon} size={theme.iconSize.lg} color={C.text} />
          </Pressable>
        )}
      </View>
    </ScaleLimit>
  );
}

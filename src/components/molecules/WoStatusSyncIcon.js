import React from 'react';
import { Alert, TouchableOpacity } from 'react-native';
import SyncIcon from '../../assets/Images/wo_status_icons/sync_error.svg';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import { WO_STATUS_SYNC, useWoStatusSync } from '../../store/WoStatusSyncStore';

// The sync icon beside a work order's status, after a status change on this device:
//   yellow = sending / queued offline, green = the ERP accepted it, red = the ERP refused it.
// Tap it to read the state -- for red, the ERP's own text. Nothing is shown until the status is changed.
const COLOR_BY_STATE = {
  [WO_STATUS_SYNC.PENDING]: Colors.statusSyncPending,
  [WO_STATUS_SYNC.SYNCED]: Colors.statusSyncSynced,
  [WO_STATUS_SYNC.ERROR]: Colors.statusSyncError,
};

const textFor = sync =>
  sync.state === WO_STATUS_SYNC.ERROR
    ? sync.message || Strings.STATUS_SYNC_FAILED
    : sync.state === WO_STATUS_SYNC.SYNCED
      ? Strings.STATUS_SYNC_SYNCED
      : Strings.STATUS_SYNC_PENDING;

const WoStatusSyncIcon = ({ workOrderId, testID, size = 16, style }) => {
  const sync = useWoStatusSync(workOrderId);
  if (!sync || !COLOR_BY_STATE[sync.state]) return null;
  const text = textFor(sync);

  return (
    <TouchableOpacity
      onPress={() => Alert.alert(Strings.STATUS_SYNC_TITLE, text)}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={[{ marginLeft: 6, justifyContent: 'center' }, style]}
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      accessibilityHint={text}
      accessibilityRole="button"
    >
      <SyncIcon width={size} height={size} color={COLOR_BY_STATE[sync.state]} />
    </TouchableOpacity>
  );
};

export default WoStatusSyncIcon;

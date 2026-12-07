import React, { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Avatar from '../atoms/Avatar';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';
import { useTechnicianAvatar } from '../../Hooks/useTechnicianAvatar';
import { useUserProfileImage } from '../../Hooks/useUserProfileImage';

// A technician's photo, same sources as the header avatar: for the logged-in
// technician the photo set in Profile > Details comes first, then the
// technician's photo. With none (or when it fails to load) the caller's own
// initials circle shows, styled by initialsStyle / labelStyle.
// size: the initials' Avatar.Text size; photoSize: the photo's, when the
// caller's initialsStyle draws a bigger circle than size (default size).
// memo: callers pass plain values and StyleSheet styles, so a parent re-render skips this.
const TechnicianAvatar = ({
  technicianId,
  technicianCode,
  initials,
  size,
  photoSize = size,
  initialsStyle,
  labelStyle,
}) => {
  const loggedInTechCode = useLoginDetailsStore(state => state?.[Strings.TECH_ID]);
  const techPhoto = useTechnicianAvatar({ technicianId, technicianCode });
  const isLoggedInTech =
    !!technicianCode && String(technicianCode).trim() === String(loggedInTechCode ?? '').trim();
  // Only the logged-in technician's avatar looks up the profile photo.
  const userImageUri = useUserProfileImage(isLoggedInTech);
  const photoUri = (isLoggedInTech && userImageUri) || techPhoto?.uri;
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => {
    setPhotoFailed(false);
  }, [photoUri]);

  if (photoUri && !photoFailed) {
    return (
      // Ring keeps the circle visible when the photo's edges match the background.
      <View style={styles.avatarRing}>
        <Avatar.Image
          size={photoSize}
          source={{ uri: photoUri }}
          style={styles.avatarImage}
          onError={() => setPhotoFailed(true)}
        />
      </View>
    );
  }
  return <Avatar.Text size={size} label={initials} style={initialsStyle} labelStyle={labelStyle} />;
};

export default memo(TechnicianAvatar);

const styles = StyleSheet.create({
  avatarImage: {
    backgroundColor: Colors.tochableColor,
    // Clips the photo to the circle - Android doesn't always round the Image itself.
    borderRadius: 999,
    overflow: 'hidden',
  },
  avatarRing: {
    // 999: stays a circle at any icon-size setting.
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.gray4,
    padding: 1,
    // Raised look: thin white rim with a drop shadow (Android needs the background for elevation).
    backgroundColor: Colors.white,
    elevation: 8,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
  },
});

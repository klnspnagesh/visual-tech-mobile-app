import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import CloseRoundIcon from '../../../../assets/Images/CloseRound.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import WoIcon from '../../../../assets/Images/ImagePath.svg';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import { FontsFamily } from '../../../../utils/Values';


export const RenderModalHeaderFooter = React.memo(
  ({ onBack, onDelete, onDownload, onClose }) => (
    <View style={styles.headerContainer}>
      {/* LEFT */}
      <View style={styles.left}>
        <Pressable onPress={onBack} hitSlop={10}>
          <ArrowIcon width={25} height={25} />
        </Pressable>
      </View>

      {/* CENTER */}
      <View style={styles.center}>
        <Text style={styles.title}>{Strings.IMAGEGALLERY}</Text>
      </View>

      {/* RIGHT */}
      <View style={styles.right}>
        <Pressable style={styles.iconPadding} onPress={onDelete}>
          <DeleteIcon width={20} height={20} />
        </Pressable>
        <Pressable style={styles.iconPadding} onPress={onDownload}>
          <DownloadIcon width={20} height={20} />
        </Pressable>
        <Pressable style={styles.iconPadding} onPress={onClose}>
          <CloseRoundIcon width={20} height={20} />
        </Pressable>
      </View>
    </View>
  )
);


export const FooterSection = React.memo(({ activeObject, userName, formatedDate,referenceTypeLabels }) => (
  <View style={styles.footer}>
    <View style={styles.footerItem}>
      <Text style={styles.footerText}>
        {referenceTypeLabels[activeObject?.reference_type]}
      </Text>
      <WoIcon width={18} height={18} />
    </View>

    <View style={{ paddingHorizontal: 10, flex: 1 }}>
      <Text style={styles.uploadedText}>Uploaded by :</Text>
      <Text style={styles.userNameText}>{userName}</Text>
      <Text>{formatedDate(activeObject?.created_date)}</Text>
    </View>
  </View>
));


const styles = StyleSheet.create({
  headerContainer: {
    height: 40,
    borderBottomWidth: 2,
    borderBottomColor: '#1A60A3',
    justifyContent: 'center',
  },
  left: {
    position: 'absolute',
    left: 5,
  },
  center: {
    alignSelf: 'center',
  },
  right: {
    position: 'absolute',
    right: 0,
    flexDirection: 'row',
  },
  iconPadding: {
    padding: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.black,
  },
  footer: { flexDirection: 'row', padding: 10 },
    footerItem: {
      width: '45%',
      borderWidth: 1,
      borderColor: Colors.gray4,
      borderRadius: 6,
      padding: 8,
      flexDirection: 'row',
    },
    footerText: {
      color: Colors.blue7,
      fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    },
    uploadedText: {
      color: Colors.blue7,
      fontFamily: FontsFamily.SOFIAPROMEDIUM,
    },
    userNameText: {
      color: Colors.blue7,
      fontFamily: FontsFamily.SOFIAPROMEDIUM,
      flexShrink: 1,
    },
    landscapeIndexOverlay: {
      position: 'absolute',
      width: '100%',
      backgroundColor: 'rgba(255,255,255,0.55)',
    },
    landscapeFooterOverlay: {
      position: 'absolute',
      bottom: 10,
      width: '100%',
      backgroundColor: 'rgba(255,255,255,0.55)',
    },
});

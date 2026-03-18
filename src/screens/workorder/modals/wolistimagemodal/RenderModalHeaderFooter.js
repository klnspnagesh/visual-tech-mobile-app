import React from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import CloseRoundIcon from '../../../../assets/Images/CloseRound.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import WoIcon from '../../../../assets/Images/ImagePath.svg';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import { FontsFamily } from '../../../../utils/Values';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { EQUIPMENT, MEDIA, referenceTypeLabels, TOP_TABS_NAVIGATION } from '../../../../utils/constants';


export const RenderModalHeaderFooter = React.memo(
  ({ onBack, onDelete, onDownload, onClose,workOrderAttachments,screenName}) => (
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
        {screenName !== 'ReportBugPreview' && (
          <>
            {screenName !== 'FileRoom' && (
              <Pressable style={styles.iconPadding} onPress={()=>onDelete()}>
                <DeleteIcon width={20} height={20} />
              </Pressable>
            )}
           {typeof onDownload === 'function' && (
            <Pressable style={styles.iconPadding} onPress={onDownload}>
              <DownloadIcon width={20} height={20} />
            </Pressable>
           )}
          </>
        )}
        <Pressable style={styles.iconPadding} onPress={onClose}>
          <CloseRoundIcon width={20} height={20} />
        </Pressable>
      </View>
    </View>
  )
);




export const FooterSection = React.memo(({ activeObject, userName, formatedDate, referenceTypeName, referenceTypeObj, navigation, onClose,screenName }) => {

const handleNavigation = (object) => {
  if(screenName === "Media Center"){
    return;
  }
  const respectedType = referenceTypeLabels[activeObject?.reference_type];
  onClose()
  if (respectedType === 'Equipment') {
    Alert.alert('Equipment');
  }
  else if (respectedType === 'Work Order') {
    SubNavigation({
      to: TOP_TABS_NAVIGATION,
      params: {
        sono: object?.work_order_id,
        interfacenumber: object?.interface_number
          ? object?.interface_number
          : object?.interface_id,
        custNo: object?.customer_id,
        customerName: 'sudheer',
        customerDesc: object?.Customer?.description
          ? object?.Customer?.description
          : '',
        jobStatus: object?.status,
        // cookies: params?.cookies,
        attachment: object?.attachments,
        woObject: object,
        woName: object?.name || '',
        screen: MEDIA,
      },
      navigation: navigation,
    });
  }
  else if (respectedType === 'Work Order Step') {
    Alert.alert('Step');
  }
  else {
    Alert.alert('Unknown reference type');
  }
};

return (
  screenName !== 'ReportBugPreview' && (
    <View style={styles.footer}>
      <Pressable style={styles.footerItem}>
        {/* // onPress={() => handleNavigation(referenceTypeObj)}> */}
        <View style={{ flexDirection: 'row' }}>
          <Text style={styles.footerText}>
            {referenceTypeLabels[activeObject?.reference_type]}
          </Text>
          <View style={{ marginLeft: 5,flexDirection:'row' }}>  
            <WoIcon width={18} height={18} style={{marginLeft:4}}/></View>
        </View>
        <View>
          <Text numberOfLines={2}>{referenceTypeName}</Text>
        </View>
      </Pressable>
      <View style={{
        paddingHorizontal: 10,
        flex: 1,
      }}>
        <Text style={styles.uploadedText}>Uploaded by :</Text>
        <Text style={styles.userNameText} numberOfLines={2}>{userName}</Text>
        <Text>{formatedDate(activeObject?.created_date)}</Text>
      </View>
    </View>
    )
  );
});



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
  footer: { flexDirection: 'row', padding: 10,marginBottom:10},
  footerItem: {
    width: '45%',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    padding: 8,
    // flexDirection: 'row',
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
});

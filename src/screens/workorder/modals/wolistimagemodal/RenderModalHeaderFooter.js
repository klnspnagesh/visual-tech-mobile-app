import React from 'react';
import { View, Text, Pressable, StyleSheet, Alert, Platform } from 'react-native';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import EditPencilIcon from '../../../../assets/Images/EditPencil.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import WoIcon from '../../../../assets/Images/ImagePath.svg';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import {theme, useThemeColors} from '../../../../theme';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { EQUIPMENT, MEDIA, referenceTypeLabels, TOP_TABS_NAVIGATION, WORK_FLOW } from '../../../../utils/constants';
import moment from 'moment';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { wo_list_image_test_ids } from '../../../../utils/AutomationTestId';
import { useRenamedText } from '../../../../Hooks/usePageNames';

export const RenderModalHeaderFooter = React.memo(
  ({ onBack, onDelete, onDownload, onEdit, onRename, workOrderAttachments, screenName, fileName }) => (
    <View style={styles.headerContainer}>
      <View style={styles.side}>
        <Pressable
          testID={wo_list_image_test_ids.wo_image_header_back}
          accessible={true}
          accessibilityLabel={wo_list_image_test_ids.wo_image_header_back}
          onPress={onBack}
          hitSlop={10}>
          <ArrowIcon width={theme.iconSize.px25} height={theme.iconSize.px25} />
        </Pressable>
      </View>

      <View style={styles.center} pointerEvents="box-none">
        <Pressable
          testID={wo_list_image_test_ids.wo_image_header_title}
          accessible={true}
          accessibilityLabel={wo_list_image_test_ids.wo_image_header_title}
          // iOS exposes this as a separate value; Android appends it to content-desc,
          // which would break the exact ~wo_image_header_title match.
          accessibilityValue={Platform.OS === 'ios' ? { text: fileName } : undefined}
          onPress={onRename}
          disabled={!onRename}
          style={styles.titlePressable}
          hitSlop={8}>
          <Text
            style={[styles.title, !!onRename && styles.titleTappable]}
            numberOfLines={1}
            ellipsizeMode="tail">
            {fileName}
          </Text>
        </Pressable>
      </View>

      <View style={[styles.side, styles.right]}>
        {screenName !== 'ReportBugPreview' && screenName !== 'StepInstruction' && (
          <>
            {typeof onEdit === 'function' && (
              <Pressable
                testID={wo_list_image_test_ids.wo_image_header_edit}
                accessible={true}
                accessibilityLabel={wo_list_image_test_ids.wo_image_header_edit}
                style={styles.iconPadding}
                onPress={onEdit}>
                <EditPencilIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
            )}
            {screenName !== 'FileRoom' && screenName !== 'PartsCatalog' && screenName !== 'UserProfileImage' && (
              <Pressable
                testID={wo_list_image_test_ids.wo_image_header_delete}
                accessible={true}
                accessibilityLabel={wo_list_image_test_ids.wo_image_header_delete}
                style={styles.iconPadding}
                onPress={() => onDelete()}>
                <DeleteIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
            )}
            {typeof onDownload === 'function' && (
              <Pressable
                testID={wo_list_image_test_ids.wo_image_header_download}
                accessible={true}
                accessibilityLabel={wo_list_image_test_ids.wo_image_header_download}
                style={styles.iconPadding}
                onPress={onDownload}>
                <DownloadIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
            )}
          </>
        )}
      </View>
    </View>
  )
);

export const FooterSection = React.memo(({ activeObject, userName, formatedDate, referenceTypeName, referenceTypeObj, navigation, onClose,screenName, originalRefType, originalRefId,props }) => {
// The reference type label shows the sponsor's page names; the checks below
// keep the built-in label.
const rt = useRenamedText();
const themeColors = useThemeColors();
const labelInk = { color: themeColors.link };

const handleNavigation = (object) => {
    
  if(screenName === "Media Center"){
    return;
  }
  const respectedType = referenceTypeLabels[originalRefType];
  onClose()
  if (respectedType === 'Equipment') {
    const {equipmentProps} = props?.route?.params;

     SubNavigation({
          to: Strings.TOP_EQUIP_TABS_NAVIGATION,
          params: {
            equipmentName: object?.equipment_type,
            equipmentId: object?.equipment_id,
            id: equipmentProps?.id,
            route: equipmentProps?.route || {sono:referenceTypeObj?.work_order_id, customerName:referenceTypeObj?.customer_name},
            equipObj: equipmentProps?.equipObj || referenceTypeObj,
            editable: false,
            pageName:equipmentProps?.pageName || '',
            from_screen: equipmentProps?.from_screen || '',
            sono: referenceTypeObj?.workOrder?.work_order_id,
            mBoardProps:{},
            status: referenceTypeObj?.workOrder?.status,
            custName: referenceTypeObj?.workOrder?.customer_name,
            custNo: referenceTypeObj?.workOrder?.customer_id,
            interfacenumber: referenceTypeObj?.workOrder?.interface_number,
            work_order_workflow_id: referenceTypeObj?.work_order_workflow_id,
            screen: 'library',
          },
          navigation: navigation,
        });
    return;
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
        customerName: object?.customer_name,
        customerDesc: object?.Customer?.description
          ? object?.Customer?.description
          : '',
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
  
    SubNavigation({
      to: TOP_TABS_NAVIGATION,
      params: {
        sono: object?.workOrder?.work_order_id,
        interfacenumber: object?.workOrder?.interface_number
          ? object?.workOrder?.interface_number
          : object?.workOrder?.interface_id,
        custNo: object?.workOrder?.customer_id,
        customerName: object?.workOrder?.customer_name,
        customerDesc: object?.workOrder?.Customer?.description
          ? object?.workOrder?.Customer?.description
          : '',
        jobStatus: object?.workOrder?.status,
        // cookies: params?.cookies,
        attachment: object?.workOrder?.attachments,
        woObject: object,
        woName: object?.workOrder?.name || '',
        screen: WORK_FLOW,
      },
      navigation: navigation,
    });
  }
  else if (respectedType === 'Customer') {
     navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'library',
                custItem: referenceTypeObj?.customer_id,
                wonum: referenceTypeObj?.workOrder?.work_order_id,
                status: referenceTypeObj?.workOrder?.status,
                interfacenumber: referenceTypeObj?.workOrder?.interface_number,
                custName: referenceTypeObj?.name,
                woName: referenceTypeObj?.workOrder?.name,
                from_screen:Strings.FILEROOM
              });
  }
  else {
    Alert.alert('Unknown reference type');
  }
};
return (
  screenName !== 'ReportBugPreview' && screenName !== 'PartsCatalog' && screenName !== 'UserProfileImage' && (
    <View style={styles.footer}>
      {/* No reference yet (e.g. dataplate scan on equipment that isn't saved) — hide instead of showing ": 0". */}
      {!!originalRefId && (
      <Pressable style={styles.footerItem}
      testID={wo_list_image_test_ids.wo_image_footer_reference_item}
      accessible={true}
      accessibilityLabel={wo_list_image_test_ids.wo_image_footer_reference_item}
      disabled={true}
         onPress={() => handleNavigation(referenceTypeObj)}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[styles.footerText, labelInk, { flexShrink: 1 }]} numberOfLines={2}>
            {rt(referenceTypeLabels[originalRefType])} : {MathTruncStringHandler(originalRefId)}
          </Text>
          <View style={{ marginLeft: 5, flexDirection: 'row', flexShrink: 0 }}>
            <WoIcon width={theme.iconSize.px18} height={theme.iconSize.px18} style={{marginLeft:4}}/></View>
        </View>
        <View>
          <Text numberOfLines={2}>{referenceTypeName}</Text>
        </View>
      </Pressable>
      )}
      <View style={{
        paddingHorizontal: 10,
        // flex: 1,
        width: '30%'
      }}>
        {/* Label in the same fixed 30% column: shrink rather than split "Uploaded" mid-word. */}
        <Text style={[styles.uploadedText, labelInk]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Uploaded by :</Text>
        <Text style={[styles.userNameText, labelInk]} numberOfLines={2}>{userName}</Text>
        {/* Fixed-format value in a 30% column: shrink rather than break mid-date. */}
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
          {' '}{moment(activeObject?.created_date).format('hh:mmA MM/DD/YYYY')}
        </Text>
      </View>
    </View>
    )
  );
});

const styles = StyleSheet.create({
  headerContainer: {
    minHeight: 40,
    borderBottomWidth: 2,
    borderBottomColor: '#1A60A3',
    flexDirection: 'row',
    alignItems: 'center',
  },
  side: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 5,
  },
  center: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 10,
  },
  right: {
    justifyContent: 'flex-end',
    paddingLeft: 0,
    paddingRight: 5,
  },
  iconPadding: {
    padding: 6,
  },
  titlePressable: {
    width: '100%',
  },
  title: {
    fontSize: theme.fontSize.base,
    fontWeight: '600',
    color: Colors.black,
    textAlign: 'center',
  },
  titleTappable: {},
  footer: { flexDirection: 'row', padding: 10,marginBottom:10},
  footerItem: {
    // width: 'auto',
    width: '70%',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    padding: 8,
    // flexDirection: 'row',
  },
  footerText: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.black,
  },
  uploadedText: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  userNameText: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
    flexShrink: 1,
  },
});

import React from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import CloseRoundIcon from '../../../../assets/Images/CloseRound.svg';
import EditPencilIcon from '../../../../assets/Images/EditPencil.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import WoIcon from '../../../../assets/Images/ImagePath.svg';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import {theme} from '../../../../theme';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { EQUIPMENT, MEDIA, referenceTypeLabels, TOP_TABS_NAVIGATION, WORK_FLOW } from '../../../../utils/constants';
import moment from 'moment';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { wo_list_image_test_ids } from '../../../../utils/AutomationTestId';

export const RenderModalHeaderFooter = React.memo(
  ({ onBack, onDelete, onDownload, onEdit, onRename, onClose, workOrderAttachments, screenName, fileName }) => (
    <View style={styles.headerContainer}>
      {/* LEFT — flex:1, same as RIGHT below, so both sides reserve equal width
          and the title is centred on the actual screen, not just centred in
          whatever space happens to be left over (which shifted it left before,
          since the icon cluster is wider than the back arrow). */}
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

      {/* CENTER */}
      <View style={styles.center} pointerEvents="box-none">
        <Pressable onPress={onRename} disabled={!onRename} style={styles.titlePressable} hitSlop={8}>
          <Text
            style={[styles.title, !!onRename && styles.titleTappable]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {fileName}
          </Text>
        </Pressable>
      </View>

      {/* RIGHT */}
      <View style={[styles.side, styles.right]}>
        {screenName !== 'ReportBugPreview' && screenName !== 'StepInstruction' && (
          <>
            {typeof onEdit === 'function' && (
              <Pressable style={styles.iconPadding} onPress={onEdit}>
                <EditPencilIcon width={20} height={20} />
              </Pressable>
            )}
            {screenName !== 'FileRoom' && screenName !== 'PartsCatalog' && (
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
        <Pressable
          testID={wo_list_image_test_ids.wo_image_header_close}
          accessible={true}
          accessibilityLabel={wo_list_image_test_ids.wo_image_header_close}
          style={styles.iconPadding}
          onPress={onClose}>
          <CloseRoundIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
        </Pressable>
      </View>
    </View>
  )
);

export const FooterSection = React.memo(({ activeObject, userName, formatedDate, referenceTypeName, referenceTypeObj, navigation, onClose,screenName, originalRefType, originalRefId,props }) => {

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
  screenName !== 'ReportBugPreview' && screenName !== 'PartsCatalog' && (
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
          <Text style={[styles.footerText, { flexShrink: 1 }]} numberOfLines={2}>
            {referenceTypeLabels[originalRefType]} : {MathTruncStringHandler(originalRefId)}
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
        <Text style={styles.uploadedText}>Uploaded by :</Text>
        <Text style={styles.userNameText} numberOfLines={2}>{userName}</Text>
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
  // LEFT and RIGHT share the same flex value so they always reserve equal
  // width — that's what pins the title to the true screen centre regardless
  // of the back arrow being narrower than the icon cluster (or how many
  // icons are shown). Any unused width just becomes blank space on the
  // lighter side rather than letting the title drift off-centre.
  side: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 5,
  },
  center: {
    flex: 2,
    // Gap on both sides so the title never touches the back arrow or the
    // right-side icons, however many of them are shown.
    paddingHorizontal: 10,
  },
  right: {
    justifyContent: 'flex-end',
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

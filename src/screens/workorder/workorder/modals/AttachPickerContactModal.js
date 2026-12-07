import React from 'react';
import {View, Modal, Text, StyleSheet, Alert,Pressable} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import {useFontSize} from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import {PickerTypes, WINDOWWIDTH} from '../../../../utils/constants';
import Loader from '../../../../utils/Loader';
// OLD: import {theme} from '../../../../theme';
import {theme, useThemeColors, Surface} from '../../../../theme';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
  ModalPositions,
  IconNames,
  scaleIconBox,
} from '../../../../utils/Values';
import { requestPickerPermission } from '../../../../components/Permissions/permissionPickerHelper';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import { scale } from '../../../../utils/Responsive';
import RNFS from 'react-native-fs';
import { wo_list_modal_test_ids } from '../../../../utils/AutomationTestId';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const AttachPickerContactModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  handleimg,
  handleNextPageNavigation,
}) => {
  const {fontSize} = useFontSize();
  // Option circles are filled like buttons (the tenant's header colour), with
  // the icon in its computed text colour - as in the workflow AttachPickerModal.
  const themeColors = useThemeColors();
  // Sized at render with scaleIconBox (useFontSize above re-renders it) so the
  // filled circle grows with the icon setting instead of clipping the glyph.
  const optionCircle = [
    styles.viewStyles,
    {
      backgroundColor: themeColors.header,
      width: scaleIconBox(50),
      height: scaleIconBox(50),
      borderRadius: scaleIconBox(25),
    },
  ];
  const [selectedDocument] = React.useState({});
  const [loading, setLoading] = React.useState(false);

const openDocumentPicker = async type => {
  const companyId = useLoginDetailsStore.getState()?.[Strings.COMPANYID];

  try {
    // ✅ Ask for permission first
    const granted = await requestPickerPermission(type);
    if (!granted) return;

    switch (type) {
      case PickerTypes.PICKERIMAGE:
        handleNextPageNavigation();
        break;

      case PickerTypes.DOCUMENT: {
        try {
          const result = await launchImageLibrary({
            mediaType: 'photo',
            selectionLimit: 1,
            quality: 1,
            includeBase64: false,
          });

          if (result.didCancel) return;
          if (result.errorCode) {
            Alert.alert('Error', result.errorMessage || 'Image picker error');
            return;
          }

          const asset = result.assets?.[0];
          if (!asset?.uri) return;

          await PostAttachmentMedia({
            uri: asset.uri,
            name: asset.fileName ?? `image_${Date.now()}.${asset.type?.split('/')[1] || 'jpg'}`,
            type: asset.type || 'image/jpeg',
            fileCopyUri: asset.uri,
          });
        } catch (error) {
          console.error('Image picker exception:', error);
          Alert.alert('Unexpected error', 'Something went wrong while selecting the image.');
        }
        break;
      }

      default:
        console.warn('Unknown picker type:', type);
    }
  } catch (err) {}
};

  const closeModal = () => {
    if (selectedDocument) {
      handleAttachPickerModal();
    }
  };

  const PostAttachmentMedia = async (item) => {
    try {
      setLoading(true);
      const uri = decodeURIComponent(item.fileCopyUri || item.uri);

      const localPath = uri.replace(/^file:\/\//, '');
      const exists = await RNFS.exists(localPath);
      if (!exists) {
        Alert.alert(
          'Image unavailable',
          'This photo could not be loaded. If it is stored in iCloud, please connect to the internet and try again.',
        );
        return;
      }

      const fileUri = uri.startsWith('file://') ? uri : `file://${uri}`;
      const img = {
        filename:  item.name,
        file_path: fileUri,
        file_type: item.type,
      };

      handleimg(img);
      handleAttachPickerModal();
      closeModal();
    } catch (error) {
      console.error('[AttachPickerContactModal] PostAttachmentMedia:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Modal
        visible={handleAttachPickerCloseModal}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        animationType={ModalPositions.FADE}>
        <Pressable
          testID={wo_list_modal_test_ids.attach_picker_modal_backdrop}
          accessible={true}
          accessibilityLabel={wo_list_modal_test_ids.attach_picker_modal_backdrop}
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={handleAttachPickerModal}>
          <View style={styles.modalContent}>
            <ModalHeader
              title={Strings.ATTACH}
              centerTitle
              inset={{top: 0, horizontal: scale(20)}}
              radius={50}
              titleStyle={styles.headerTitle}
            />
            <View>
              {loading ? (
                <View style={styles.loadingStyle}>
                  <Loader />
                </View>
              ) : (
                <View style={styles.mainView}>
                  <Pressable
                    testID={wo_list_modal_test_ids.attach_picker_modal_camera}
                    accessible={true}
                    accessibilityLabel={wo_list_modal_test_ids.attach_picker_modal_camera}
                    onPress={() => {
                      openDocumentPicker(PickerTypes.PICKERIMAGE);
                    }}>
                    <View style={styles.IconView}>
                      {/* OLD: black circle, white icon - fixed, whatever the theme.
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.CAMERA}
                          size={theme.iconSize.px25}
                          style={{color: Colors.white}}
                        />
                      </View> */}
                      <View style={optionCircle}>
                        <Surface color={themeColors.header}>
                          <Icon
                            name={IconNames.CAMERA}
                            size={theme.iconSize.px25}
                            color={themeColors.headerText}
                          />
                        </Surface>
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.CAMERA}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    testID={wo_list_modal_test_ids.attach_picker_modal_gallery}
                    accessible={true}
                    accessibilityLabel={wo_list_modal_test_ids.attach_picker_modal_gallery}
                    onPress={() => openDocumentPicker(PickerTypes.DOCUMENT)}>
                    <View style={styles.IconView}>
                      {/* OLD: black circle, white icon - fixed, whatever the theme.
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={theme.iconSize.px25}
                          style={{color: Colors.white}}
                        />
                      </View> */}
                      <View style={optionCircle}>
                        <Surface color={themeColors.header}>
                          <Icon
                            name={IconNames.DOCUMENT}
                            size={theme.iconSize.px25}
                            color={themeColors.headerText}
                          />
                        </Surface>
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.GALLERY}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        </Pressable>
      </Modal>
    </>
  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  modalContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    backgroundColor: Colors.modalbgColor,
  },
  modalContent: {
    // OLD: backgroundColor: Colors.PickerbgColor, - a fixed near-black sheet.
    // White, so the body-colour wrapper paints it with the tenant's body.
    backgroundColor: Colors.white,
    paddingBottom:scale(5),
    paddingHorizontal: scale(20),
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  header: {
    marginHorizontal: -scale(20),
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  headerText: {
    textAlign: 'center',
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    // color: Colors.modalHeaderText,
  },
  headerTitle: {
    // color: Colors.white,
  },
  viewStyles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 20,
    height: 50,
    width: 50,
    // OLD: backgroundColor: Colors.black3, - now the header colour, set inline.
    borderRadius: 25,
  },
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: 'center',
  },
  txtStyles: fontSize => ({
    // OLD: color: Colors.white, - white on the dark sheet; neutral ink is
    // repainted to read on whatever the body colour is.
    color: Colors.black,
    textAlign: alignProps.ITEMSCENTER,
  }),
  // Floors, so the label under the icon is not clipped once it grows.
  IconView: {
    alignItems: 'center',
    minWidth: 100,
    minHeight: 100,
  },
  loadingStyle: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
export default AttachPickerContactModal;

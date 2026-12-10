import React, { useState, useCallback } from 'react';
import { View, Text, Image, Pressable, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Strings from '../../../../utils/Strings';
import PenIcon from '../../../../assets/Images/signature.svg';
import EditIcon from '../../../../assets/Images/EditPencil.svg';
import PersonsIcon from '../../../../assets/Images/user.svg';
import LocationIcon from '../../../../assets/Images/location.svg';
import GalleryIcon from '../../../../assets/Images/ImageGallery.svg';
import DynamicButton from '../../../../components/DynamicButton';
import AttachPickerContactModal from '../../../workorder/workorder/modals/AttachPickerContactModal';
import CameraModal from '../../../workflow/CameraModal';
import MapModal from '../../../../components/molecules/MapModal';
import { openMapsWithPriority } from '../../../../components/molecules/MapUtil';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import SignatureScreen from '../../../../components/signature/signature';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { UserMainHeader } from '../utils/UserMainHeader';
import UserColorsSection from '../utils/UserColorsSection';
import { getImageUri } from '../../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { user_profile_test_ids } from '../../../../utils/AutomationTestId';
import { resolveSignatureDataUrl } from '../../../../services/WoSignatureService';
import Loader from '../../../../utils/Loader';
import { WorkFlowStyles } from '../../../workflow/WorkFlowStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import { scaleIconBox } from '../../../../utils/Values';

const AVATAR_SIZE = 100;
const AVATAR_EDIT_BADGE_SIZE = 24;

// lockable: read-only once the user is linked to a technician_code - that data is
// owned by the integration the technician came from (same lock as the web).
const DETAILS_FIELDS = [
  {
    key: 'firstName',
    label: 'First Name',
    required: true,
    lockable: true,
    testID: user_profile_test_ids.first_name_field,
    inputTestID: user_profile_test_ids.first_name_input,
  },
  {
    key: 'lastName',
    label: 'Last Name',
    required: true,
    lockable: true,
    testID: user_profile_test_ids.last_name_field,
    inputTestID: user_profile_test_ids.last_name_input,
  },
  {
    key: 'email',
    label: 'Email',
    keyboardType: 'email-address',
    lockable: true,
    testID: user_profile_test_ids.email_field,
    inputTestID: user_profile_test_ids.email_input,
  },
  {
    key: 'phoneNumber',
    label: 'Phone Number',
    keyboardType: 'phone-pad',
    lockable: true,
    testID: user_profile_test_ids.phone_number_field,
    inputTestID: user_profile_test_ids.phone_number_input,
  },
];
const LOCKED_FIELD_TITLE = 'Edit on your Integration Platform';
const LOCKED_FIELD_MESSAGE = 'You can’t edit this here. This can only be edited on your integration platform.';
const showLockedFieldAlert = () => Alert.alert(LOCKED_FIELD_TITLE, LOCKED_FIELD_MESSAGE);

const getInitials = name => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.map(part => part[0]).join('').substring(0, 2).toUpperCase();
};

const renderPenLogo = () => <PenIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />;
const renderLocationLogo = () => <LocationIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />;

// "address, city, state, zip, country" - same display as Create Work Order's address field.
const formatAddress = addressData =>
  [addressData?.address, addressData?.city, addressData?.state, addressData?.zip_code, addressData?.country]
    .filter(Boolean)
    .join(', ');
// Server SAS url / local file / data: URL as-is; anything else is the older base64 value.
const toAvatarUri = value =>
  /^(https?:|file:|content:|data:)/.test(String(value)) ? value : getImageUri(value);

const NOOP = () => {};
const SIGNATURE_DATA = { name: 'Profile', step_instructions: '' };
const SIGNATURE_TYPE = { master_form: true };

const UserDetailsScreen = ({ formValues, onChange, expanded, loading, fieldsLocked, colorsLoading }) => {
  // Re-renders on a size-setting change so the edit badge (scaleIconBox) tracks its icon.
  useFontSize();
  const [signatureModalVisible, setSignatureModalVisible] = useState(false);
  // Existing signature as a data: URL for the pad (null when there is none).
  const [existingSignatureUri, setExistingSignatureUri] = useState(null);
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [mapLocation, setMapLocation] = useState(null);
  const [fieldsExpanded, setFieldsExpanded] = useState(true);
  const [imagePickerVisible, setImagePickerVisible] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [cameraSwitch, setCameraSwitch] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const navigation = useNavigation();

  // Profile photo - same Camera/Gallery picker and capture handling as a contact's
  // photo (CreateContactModal). The pick is only kept here as newUserImage; the
  // Details Save uploads it as the user's image attachment (same as the web).
  const openImagePicker = useCallback(() => setImagePickerVisible(true), []);
  const closeImagePicker = useCallback(() => setImagePickerVisible(false), []);
  const handlePickedImage = useCallback(
    img => {
      if (img?.file_path) onChange('newUserImage', { uri: img.file_path, fileType: img.file_type || 'image/jpeg' });
      setImagePickerVisible(false);
    },
    [onChange],
  );
  const openCamera = useCallback(() => {
    setImagePickerVisible(false);
    setCameraVisible(true);
  }, []);
  const closeCamera = useCallback(() => setCameraVisible(false), []);
  const switchCamera = useCallback(() => setCameraSwitch(v => !v), []);
  const handleCapturedImage = useCallback(
    photo => {
      const captured = Array.isArray(photo) ? photo[0] : photo;
      if (captured?.path) {
        const uri = captured.path.startsWith('file://') ? captured.path : `file://${captured.path}`;
        onChange('newUserImage', { uri, fileType: 'image/jpeg' });
      }
      setCameraLoading(false);
      setCameraVisible(false);
    },
    [onChange],
  );

  const handleSignatureSave = useCallback(
    signature => {
      onChange('signature', signature);
      setSignatureModalVisible(false);
      setExistingSignatureUri(null);
    },
    [onChange],
  );

  const toggleFieldsExpanded = useCallback(() => setFieldsExpanded(v => !v), []);
  // Same as the workflow signature step (ViewFormButtonComponent): the pad only
  // takes a data: URL, so the existing signature (server SAS url or local file)
  // is converted first, then the pad opens with it.
  const openSignatureModal = useCallback(async () => {
    const signature = formValues.signature ?? '';
    const existingSignature = signature.startsWith('data:')
      ? signature
      : await resolveSignatureDataUrl(signature ? { original_path_url: signature } : null);
    setExistingSignatureUri(existingSignature);
    setSignatureModalVisible(true);
  }, [formValues.signature]);
  const closeSignatureModal = useCallback(() => {
    setSignatureModalVisible(false);
    setExistingSignatureUri(null);
  }, []);

  // Same as Create Work Order's handleMaps: centre on the picked address, else
  // the company address (openMapsWithPriority), then open the map picker.
  // Display only for now - user/setup has no address fields.
  const handleMaps = useCallback(async () => {
    const location = await openMapsWithPriority({ workOrderData: formValues.addressData });
    if (location) {
      setMapLocation(location);
      setMapModalVisible(true);
    }
  }, [formValues.addressData]);

  const handleMapSave = useCallback(
    ({ address, city, state, zip, country, latitude, longitude }) => {
      onChange('addressData', { address, city, state, zip_code: zip, country, latitude, longitude });
      setMapModalVisible(false);
    },
    [onChange],
  );
  const closeMapModal = useCallback(() => setMapModalVisible(false), []);
  const handleColorsChange = useCallback(colors => onChange('userColors', colors), [onChange]);

  // Full-size photo in the attachment viewer, view-only (screenName UserProfileImage).
  // Shows the unsaved pick when there is one, same as the circle.
  const openFullImage = useCallback(
    (uri, name) => {
      // The viewer's Download saves under attachment_name, so it needs the extension
      // (base64 / no-extension sources fall back to jpg, as the viewer does).
      const extension = /\.([a-z0-9]{1,5})$/i.exec(String(uri).split('?')[0])?.[1] || 'jpg';
      const attachment = {
        original_file_path: uri,
        file_type: formValues.newUserImage?.fileType || 'image/jpeg',
        attachment_name: `${name}.${extension.toLowerCase()}`,
      };
      navigation.navigate(Strings.WOLISTIMAGESCREEN, {
        activeObject: attachment,
        workOrderAttachments: [attachment],
        Index: 0,
        handleImageIndex: NOOP,
        deleteAttachment: NOOP,
        screenName: 'UserProfileImage',
      });
    },
    [navigation, formValues.newUserImage?.fileType],
  );

  if (!expanded) return null;

  // Same loader as the work order details screen.
  if (loading) {
    return (
      <View style={WorkFlowStyles.loaderStyle}>
        <Loader />
      </View>
    );
  }

  const displayName = `${formValues.firstName ?? ''} ${formValues.lastName ?? ''}`.trim() || 'Your Name';
  const initials = getInitials(displayName === 'Your Name' ? 'Y N' : displayName);
  const avatarSource = formValues.newUserImage?.uri || formValues.userImage;
  const editBadgeSize = scaleIconBox(AVATAR_EDIT_BADGE_SIZE);
  const editBadgeBox = { width: editBadgeSize, height: editBadgeSize, borderRadius: editBadgeSize / 2 };

  return (
    <View style={styles.section}>
      <UserMainHeader
        Icon={PersonsIcon}
        title="Details"
        showAdd={false}
        expanded={fieldsExpanded}
        onToggle={toggleFieldsExpanded}
      />
      {fieldsExpanded && (
        <>
          <View style={styles.avatarWrapper}>
            {/* Same raised ring as the app header and drawer avatar, when there is a photo. */}
            <View style={avatarSource ? styles.avatarRing : null}>
            <View style={styles.avatarCircle}>
              {avatarSource ? (
                // OLD: <Image source={{ uri: toAvatarUri(avatarSource) }} style={styles.avatarImage} />
                <Pressable
                  onPress={() => openFullImage(toAvatarUri(avatarSource), displayName)}
                  testID={user_profile_test_ids.avatar_image}
                  accessible={true}
                  accessibilityLabel={user_profile_test_ids.avatar_image}
                >
                  <Image source={{ uri: toAvatarUri(avatarSource) }} style={styles.avatarImage} />
                </Pressable>
              ) : (
                // Initials sit in the fixed photo circle: shrink to fit it at a large text size.
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}
                  style={styles.avatarInitials}
                >
                  {initials}
                </Text>
              )}
              <Pressable
                style={[styles.avatarEditBadge, editBadgeBox]}
                onPress={openImagePicker}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                testID={user_profile_test_ids.avatar_edit}
                accessible={true}
                accessibilityLabel={user_profile_test_ids.avatar_edit}
              >
                <EditIcon width={theme.iconSize.px14} height={theme.iconSize.px14} />
              </Pressable>
            </View>
            </View>
            <DynamicButton
              title={avatarSource ? 'Change Image' : 'Upload an Image'}
              Icon={GalleryIcon}
              onPress={openImagePicker}
              btnSizeValue={16}
              style={styles.changeImageButton}
              testID={user_profile_test_ids.change_image_button}
            />
          </View>
          {DETAILS_FIELDS.map(field => {
            const locked = fieldsLocked && field.lockable;
            return (
              <Pressable
                key={field.key}
                disabled={!locked}
                onPress={showLockedFieldAlert}
                testID={field.testID}
                accessible={false}
              >
                <CustomTextInputField
                  testID={field.inputTestID}
                  label={field.label}
                  required={field.required}
                  placeholder={field.placeholder ?? 'Input Value'}
                  value={formValues[field.key] ?? ''}
                  onChangeText={val => onChange(field.key, val)}
                  keyboardType={field.keyboardType}
                  editable={!locked && (field.editable ?? true)}
                  multiline={false}
                />
              </Pressable>
            );
          })}
          <Pressable
            onPress={handleMaps}
            testID={user_profile_test_ids.address_field}
            accessible={false}
            accessibilityLabel={user_profile_test_ids.address_field}
          >
            <CustomTextInputField
              testID={user_profile_test_ids.address_input}
              label="Address"
              placeholder="Input Address"
              value={formatAddress(formValues.addressData)}
              onChangeText={NOOP}
              multiline={false}
              editable={false}
              rightIconRequire
              LogoComponent={renderLocationLogo}
            />
          </Pressable>
          <Pressable
            onPress={openSignatureModal}
            testID={user_profile_test_ids.signature_field}
            accessible={false}
            accessibilityLabel={user_profile_test_ids.signature_field}
          >
            {formValues.signature ? (
              // The saved signature itself (server SAS url, local file, or a new drawing).
              <View>
                <Text style={styles.signatureLabel}>Signature:</Text>
                <View style={styles.signatureBox}>
                  <Image
                    source={{ uri: formValues.signature }}
                    style={styles.signatureImage}
                    resizeMode="contain"
                    testID={user_profile_test_ids.signature_image}
                    accessibilityLabel={user_profile_test_ids.signature_image}
                  />
                  <View style={styles.signatureIcon}>{renderPenLogo()}</View>
                </View>
              </View>
            ) : (
              <CustomTextInputField
                testID={user_profile_test_ids.signature_input}
                label="Signature"
                placeholder="Tap to sign"
                value=""
                onChangeText={NOOP}
                multiline={false}
                editable={false}
                rightIconRequire
                LogoComponent={renderPenLogo}
              />
            )}
          </Pressable>
          {/* Same place as web: the colours sit in the Details section. */}
          <UserColorsSection
            colors={formValues.userColors}
            onChange={handleColorsChange}
            loading={colorsLoading}
          />
        </>
      )}

      {imagePickerVisible && (
        <AttachPickerContactModal
          handleAttachPickerModal={closeImagePicker}
          handleAttachPickerCloseModal={imagePickerVisible}
          handleimg={handlePickedImage}
          handleNextPageNavigation={openCamera}
        />
      )}

      {cameraVisible && (
        <CameraModal
          handleCameraModal={closeCamera}
          handleCameraCloseModal={cameraVisible}
          takePicture={handleCapturedImage}
          switchCameraFun={switchCamera}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setCameraSwitch}
          loading={cameraLoading}
          setloading={setCameraLoading}
          singleCapture={true}
        />
      )}

      {mapModalVisible && (
        <MapModal
          visible={mapModalVisible}
          location={mapLocation}
          onMapSave={handleMapSave}
          onClose={closeMapModal}
        />
      )}

      {signatureModalVisible && (
        <SignatureScreen
          isVisible={signatureModalVisible}
          onClose={closeSignatureModal}
          onSave={handleSignatureSave}
          signatureData={SIGNATURE_DATA}
          signatureType={SIGNATURE_TYPE}
          existingSignatureUri={existingSignatureUri}
        />
      )}
    </View>
  );
};

export default React.memo(UserDetailsScreen);

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  avatarWrapper: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatarCircle: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: Colors.blue7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
    fontSize: 28,
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  // OLD: thin white rim + grey hairline with a drop shadow.
  // avatarRing: {
  //   borderRadius: 999,
  //   borderWidth: StyleSheet.hairlineWidth,
  //   borderColor: Colors.gray4,
  //   padding: 2,
  //   backgroundColor: Colors.white,
  //   elevation: 10,
  //   shadowColor: Colors.black,
  //   shadowOffset: { width: 0, height: 4 },
  //   shadowOpacity: 0.35,
  //   shadowRadius: 6,
  // },
  avatarRing: {
    // OLD: borderRadius: 999 - boxShadow doesn't clamp it, so the rim drew square.
    // Exact half of the AVATAR_SIZE photo.
    borderRadius: AVATAR_SIZE / 2,
    // OLD: outer neumorphic shadow.
    // boxShadow: '-4px -4px 8px rgba(255, 255, 255, 0.22), 6px 7px 12px rgba(0, 0, 0, 0.5)',
    // OLD: raised-button rim (read as a border).
    // padding: 5,
    // boxShadow: 'inset 5px 5px 6px rgba(255, 255, 255, 0.55), inset -5px -5px 8px rgba(0, 0, 0, 0.5)',
  },
  // OLD: bevel overlay on the photo (cut its edge).
  // avatarBevel: {
  //   ...StyleSheet.absoluteFillObject,
  //   borderRadius: 999,
  //   boxShadow: 'inset 5px 5px 6px rgba(255, 255, 255, 0.55), inset -5px -5px 8px rgba(0, 0, 0, 0.5)',
  // },
  // Matches CustomTextInputField's label and box.
  signatureLabel: {
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: theme.fontSize.base,
    marginVertical: 4,
  },
  signatureBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingLeft: 8,
  },
  signatureImage: {
    flex: 1,
    height: 60,
  },
  signatureIcon: {
    marginHorizontal: 12,
  },
  changeImageButton: {
    marginTop: 10,
    alignSelf: 'center',
  },
  // width/height/borderRadius come from scaleIconBox at render time.
  avatarEditBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

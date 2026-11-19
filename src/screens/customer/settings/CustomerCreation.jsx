import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';

import DynamicButton from '../../../components/DynamicButton';
import CustomTextInputField from '../../../components/CustomTextInputField';
import CloseSVGIcon from '../../../assets/Images/CloseMain.svg';
import SaveSVGIcon from '../../../assets/Images/save.svg';
// import CloseMainIcon from '../../../assets/Images/CloseOverlay.svg';
import LocationSVGIcon from '../../../assets/Images/location.svg';
import { scale } from '../../../utils/Responsive';
import { useLoginDetailsStore } from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import db from '../../../sqlDatabase/SqliteMainDb';
import MapModal from '../../../components/molecules/MapModal';
import ModalHeader from '../../../components/molecules/ModalHeader';
import { customer_test_ids } from '../../../utils/AutomationTestId';
import {
  parsePhoneNumberFromString,
  isValidPhoneNumber,
} from 'libphonenumber-js';
import debounce from 'lodash.debounce';
import { getSponsorCountry } from '../../../services/LocalStorage';
import { getCountryCodeFromName } from '../../../utils/constants';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
const EMPTY_ERRORS = { customerName: false, email: false, telephone: false, address: false };

const CustomerCreation = ({ visible, onClose, onSave }) => {

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [country, setCountry] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [defaultCustomer, setDefaultCustomer] = useState(null);
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [phoneRegion, setPhoneRegion] = useState('US');

  const window = useWindowDimensions();
  // Measure the modal's own container: on iOS the Modal is presented in its
  // own view controller, so useWindowDimensions can report stale/portrait
  // values in landscape. Fall back to the window until we have a measurement.
  const [modalSize, setModalSize] = useState({ width: 0, height: 0 });
  const width = modalSize.width || window.width;
  const height = modalSize.height || window.height;
  const isLandscape = width > height;

  const iconSizeValue = 22;
  // const headerFontSize = theme.fontSize.lg;
  const locationIconSize = 20;
  // const closeIconSize = 22;

  const addressDisplay = useMemo(
    () => [address, city, addrState, zipCode, country].filter(Boolean).join(', '),
    [address, city, addrState, zipCode, country],
  );

  const resetFields = useCallback(() => {
    setCustomerName('');
    setEmail('');
    setTelephone('');
    setAddress('');
    setCity('');
    setAddrState('');
    setZipCode('');
    setCountry('');
    setLatitude('');
    setLongitude('');
    setErrors(EMPTY_ERRORS);
    setDefaultCustomer(null);
  }, []);

  const handleClose = useCallback(() => {
    Keyboard.dismiss();
    resetFields();
    onClose();
  }, [resetFields, onClose]);

  const isTelephoneValid = useCallback((value) => {
    const rawNumber = value.replace(/[^\d+]/g, '');
    if (!rawNumber) return false;
    try {
      const parsedNumber = parsePhoneNumberFromString(rawNumber, phoneRegion);
      return !!(parsedNumber && isValidPhoneNumber(parsedNumber.number));
    } catch (error) {
      return false;
    }
  }, [phoneRegion]);

  const validate = useCallback(() => {
    const nameErr = customerName.trim() === '';
    const emailErr = email.trim() === '' || !EMAIL_REGEX.test(email.trim());
    const telephoneErr = !isTelephoneValid(telephone);
    const addressErr = addressDisplay.trim() === '' || addressDisplay.trim().length < 5;
    setErrors({ customerName: nameErr, email: emailErr, telephone: telephoneErr, address: addressErr });
    return !nameErr && !emailErr && !telephoneErr && !addressErr;
  }, [customerName, email, telephone, addressDisplay, isTelephoneValid]);

  const handleSave = useCallback(() => {
    Keyboard.dismiss();
    if (!validate()) return;
    onSave?.({
      customerName,
      email,
      telephone,
      address,
      city,
      state: addrState,
      zip_code: zipCode,
      country,
      latitude,
      longitude,
    });
    resetFields();
  }, [validate, onSave, customerName, email, telephone, address, city, addrState, zipCode, country, latitude, longitude, resetFields]);

  const handleMapSave = useCallback(({ address: mapAddress, city: mapCity, state: mapStateVal, zip: mapZip, country: mapCountry, latitude: lat, longitude: lng }) => {
    if (mapAddress !== undefined) setAddress(mapAddress);
    if (mapCity !== undefined) setCity(mapCity);
    if (mapStateVal !== undefined) setAddrState(mapStateVal);
    if (mapZip !== undefined) setZipCode(mapZip);
    if (mapCountry !== undefined) setCountry(mapCountry);
    if (lat) setLatitude(String(lat));
    if (lng) setLongitude(String(lng));
    setMapModalVisible(false);
  }, []);

  const handleMapModalClose = useCallback(() => setMapModalVisible(false), []);
  const openMapModal = useCallback(() => setMapModalVisible(true), []);

  const handleCustomerNameChange = useCallback((t) => {
    setCustomerName(t);
    if (t.trim()) setErrors(prev => ({ ...prev, customerName: false }));
  }, []);

  const handleEmailChange = useCallback((t) => {
    setEmail(t.replace(/\s/g, ''));
    setErrors(prev => ({ ...prev, email: false }));
  }, []);

  const formatPhone = useCallback(
    debounce(async (text) => {
      const rawNumber = text.replace(/[^\d+]/g, '');
      try {
        const sponsorCountry = await getSponsorCountry();
        const parsedNumber = parsePhoneNumberFromString(
          rawNumber,
          getCountryCodeFromName(sponsorCountry?.country) || phoneRegion
        );
        if (parsedNumber && isValidPhoneNumber(parsedNumber.number)) {
          setTelephone(parsedNumber.formatNational());
          setErrors(prev => ({ ...prev, telephone: false }));
        } else {
          setTelephone(rawNumber);
        }
      } catch (error) {
        console.error('Error formatting phone number:', error);
        setTelephone(rawNumber);
      }
    }, 150),
    [phoneRegion],
  );

  const handleTelephoneChange = useCallback((t) => {
    let digitCount = 0;
    let truncated = '';
    for (const ch of t) {
      if (/\d/.test(ch)) {
        if (digitCount >= 10) continue;
        digitCount++;
      }
      truncated += ch;
    }
    setTelephone(truncated);
    setErrors(prev => ({ ...prev, telephone: false }));
    formatPhone(truncated);
  }, [formatPhone]);

  const handleAddressChange = useCallback((t) => {
    setAddress(t);
    setCity('');
    setAddrState('');
    setZipCode('');
    setCountry('');
    setLatitude('');
    setLongitude('');
    setErrors(prev => ({ ...prev, address: false }));
  }, []);

  const handleEmailBlur = useCallback(() => {
    if (email.trim() !== '' && !EMAIL_REGEX.test(email.trim())) {
      setErrors(prev => ({ ...prev, email: true }));
    }
  }, [email]);

  const handleTelephoneBlur = useCallback(() => {
    if (telephone.trim() !== '' && !isTelephoneValid(telephone)) {
      setErrors(prev => ({ ...prev, telephone: true }));
    }
  }, [telephone, isTelephoneValid]);

  const handleAddressBlur = useCallback(() => {
    if (addressDisplay.trim() !== '' && addressDisplay.trim().length < 5) {
      setErrors(prev => ({ ...prev, address: true }));
    }
  }, [addressDisplay]);

  const LocationIcon = useCallback(() => (
    <Pressable
      testID={customer_test_ids.customer_creation_map_icon}
      accessible={true}
      accessibilityLabel={customer_test_ids.customer_creation_map_icon}
      onPress={openMapModal}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
      <LocationSVGIcon
        width={locationIconSize}
        height={locationIconSize}
        style={styles.locationIcon}
      />
    </Pressable>
  ), [openMapModal, locationIconSize]);

  const mapLocation = useMemo(
    () => latitude && longitude
      ? { lat: parseFloat(latitude), lng: parseFloat(longitude), address: addressDisplay }
      : undefined,
    [latitude, longitude, addressDisplay],
  );

  const getDefaultCustomer = useCallback(() => {
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM customer WHERE interface_number = '*' AND sponsor_id = ? AND name ='COD'`,
        [sponsor_id],
        (_tx, results) => {
          if (results.rows.length > 0) {
            setDefaultCustomer(results.rows.item(0));
          }
        },
        (_tx, error) => {
          console.error('Default customer query error:', error);
        },
      );
    });
  }, []);

  useEffect(() => {
    if (visible) {
      getDefaultCustomer();
      getSponsorCountry().then((sponsorCountry) => {
        const resolvedRegion = getCountryCodeFromName(sponsorCountry?.country);
        if (resolvedRegion) setPhoneRegion(resolvedRegion);
      });
    }
  }, [visible, getDefaultCustomer]);

  useEffect(() => {
    if (!defaultCustomer) return;
    setCustomerName(defaultCustomer.name ?? '');
    setEmail(defaultCustomer.email ?? '');
    const rawPhone = (defaultCustomer.telephone ?? '').replace(/\D/g, '').slice(0, 10);
    setTelephone(rawPhone);
    if (rawPhone) formatPhone(rawPhone);
    setAddress(defaultCustomer.address || '');
    setCity(defaultCustomer.city || '');
    setAddrState(defaultCustomer.state || '');
    setZipCode(defaultCustomer.zip_code || '');
    setCountry(defaultCustomer.country || '');
    setLatitude(defaultCustomer.latitude ?? '');
    setLongitude(defaultCustomer.longitude ?? '');
  }, [defaultCustomer]);

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        // iOS keeps the modal fixed and lets the ScrollView inset for the
        // keyboard (automaticallyAdjustKeyboardInsets); Android keeps avoidance.
        behavior={Platform.OS === 'ios' ? undefined : 'translate-with-padding'}
        onLayout={({ nativeEvent }) => {
          const { width: w, height: h } = nativeEvent.layout;
          setModalSize(prev => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
        }}
      >
        <SafeAreaView style={styles.safeArea}>
          <TouchableWithoutFeedback
            testID={customer_test_ids.customer_creation_backdrop}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_creation_backdrop}
            onPress={Keyboard.dismiss}>
            <View style={StyleSheet.absoluteFillObject} />
          </TouchableWithoutFeedback>

          <View style={[styles.centerWrapper, isLandscape && styles.centerWrapperLandscape]}>
            <View style={styles.modalCard}>

              <ModalHeader
                title="Create Customer"
                onClose={handleClose}
                closeTestID={customer_test_ids.customer_creation_close}
                inset={0}
                radius={10}
              />
              {/* <View style={[styles.header, isLandscape && styles.headerLandscape]}> */}
              {/*   <Text style={styles.headerText(headerFontSize)}> */}
              {/*     Create Customer */}
              {/*   </Text> */}
              {/*   <Pressable */}
              {/*   testID={customer_test_ids.customer_creation_close} */}
              {/*   accessible={true} */}
              {/*   accessibilityLabel={customer_test_ids.customer_creation_close} */}
              {/*   onPress={handleClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}> */}
              {/*   <CloseMainIcon width={closeIconSize} height={closeIconSize}  /> */}
              {/*   </Pressable> */}
              {/* </View> */}

              <ScrollView
                style={isLandscape && { maxHeight: height * (Platform.OS === 'ios' ? 0.45 : 0.55) }}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                contentInsetAdjustmentBehavior="never"
              >
              <View style={[styles.body, isLandscape && styles.bodyLandscape]}>

                <CustomTextInputField
                  label="Customer Name"
                  testID={customer_test_ids.customer_creation_name_input}
                  errorBorder={errors.customerName}
                  value={customerName}
                  onChangeText={handleCustomerNameChange}
                  placeholder="Please enter customer name"
                />
                {errors.customerName && <Text style={styles.errorMsg}>Customer name is required</Text>}

                <CustomTextInputField
                  label="Email"
                  testID={customer_test_ids.customer_creation_email_input}
                  errorBorder={errors.email}
                  value={email}
                  onChangeText={handleEmailChange}
                  onBlur={handleEmailBlur}
                  placeholder="Please enter email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  multiline={false}
                />
                {errors.email && <Text style={styles.errorMsg}>{email.trim() === '' ? 'Email is required' : 'Enter a valid email address'}</Text>}

                <CustomTextInputField
                  label="Telephone"
                  testID={customer_test_ids.customer_creation_telephone_input}
                  errorBorder={errors.telephone}
                  value={telephone}
                  onChangeText={handleTelephoneChange}
                  onBlur={handleTelephoneBlur}
                  placeholder="Please enter telephone number"
                  keyboardType="phone-pad"
                  multiline={false}
                  maxLength={14}
                />
                {errors.telephone && <Text style={styles.errorMsg}>{telephone.trim() === '' ? 'Telephone is required' : 'Enter a valid phone number'}</Text>}

                <CustomTextInputField
                  label="Address"
                  testID={customer_test_ids.customer_creation_address_input}
                  errorBorder={errors.address}
                  value={addressDisplay}
                  onChangeText={handleAddressChange}
                  onBlur={handleAddressBlur}
                  placeholder="Please enter address"
                  rightIconRequire
                  LogoComponent={LocationIcon}
                />
                {errors.address && <Text style={styles.errorMsg}>{address.trim() === '' ? 'Address is required' : 'Address must be at least 5 characters'}</Text>}

              </View>
              </ScrollView>

              <View style={styles.footer}>
                <DynamicButton
                  testID={customer_test_ids.customer_creation_cancel}
                  title="Cancel"
                  Icon={CloseSVGIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={handleClose}
                />
                <DynamicButton
                  testID={customer_test_ids.customer_creation_save}
                  title="Save"
                  Icon={SaveSVGIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={handleSave}
                />
              </View>
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
      <MapModal
        visible={mapModalVisible}
        onClose={handleMapModalClose}
        location={mapLocation}
        onMapSave={handleMapSave}
      />
    </Modal>
  );
};

export default React.memo(CustomerCreation);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerWrapper: {
    width: '90%',
    // with modalCard's flexShrink, lets the ScrollView take over when large
    // text makes the form taller than the screen
    maxHeight: '100%',
    // maxWidth: 480,
  },
  centerWrapperLandscape: {
    width: '70%',
  },
  modalCard: {
    flexShrink: 1,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    elevation: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(10),
    paddingVertical: scale(3),
    // backgroundColor: Colors.modalHeaderBg,
  },
  headerLandscape: {
    paddingVertical: scale(3),
  },
  headerText: (fontSize) => ({
    color: Colors.black,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.medium,
    fontSize,
    flexShrink: 1,
  }),
  body: {
    paddingHorizontal: scale(12),
  },
  errorMsg: {
    color: Colors.red,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    marginTop: 2,
    marginLeft: 2,
  },
  locationIcon: {
    marginRight: 10,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    justifyContent: 'space-between',
    paddingHorizontal: scale(12),
    paddingTop: scale(6),
    paddingBottom: scale(10),
    backgroundColor: Colors.white,
  },
});
 
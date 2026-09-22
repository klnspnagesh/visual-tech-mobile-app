import React, { useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Pressable,
} from 'react-native';

import {theme} from '../../theme';
import {
  alignProps,
  FlexProps,
  JustifyContentProps,
} from '../../utils/Values';

import Colors from '../../utils/Colors';
import ArrowIcon from '../../assets/Images/arrow.svg';
import { parts_test_ids } from '../../utils/AutomationTestId';
import { getRolePermission } from '../../utils/rolePermissions';

const PartsDetails = ({ navigation, route }) => {
  const canViewPartsDetails = getRolePermission('parts.details.view');
  const partDetails = route?.params || {};
  const { width, height } = useWindowDimensions();
  const isSmallScreen = width < 375;
  const isLandscape = width > height;

  const handleBackPress = ()=>{
    navigation.goBack()
  }

  useEffect(() => {
    if (!canViewPartsDetails) {
      navigation.goBack();
    }
  }, [canViewPartsDetails]);

  const sectionTitleSize = isSmallScreen ? 16 : 18;
  // const extendedPrice = partDetails?.net_price * cartCounter?.[partDetails?.part_number]?.count ?? partDetails?.unit_price * cartCounter?.[partDetails?.part_number]?.count ?? 0

  if (!canViewPartsDetails) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
        testID={parts_test_ids.parts_details_back}
        accessible={true}
        accessibilityLabel={parts_test_ids.parts_details_back}
          onPress={handleBackPress}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [
            styles.padding8,
            pressed && styles.pressedOpacity
          ]}
        >
          <ArrowIcon
            width={theme.iconSize.lg}
            height={theme.iconSize.lg}
          />
        </Pressable>
        <View style={{ width: '90%', justifyContent: 'center', alignItems: 'center' }}>
          <Text style={[styles.headerTitle]}>
            Part Details
          </Text>
        </View>

      </View>
      {/* 🔄 Scrollable Content */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        {/* IMAGE */}
        <View
          style={[
            styles.imageContainer,
            { height: isLandscape ? 120 : 200 },
          ]}
        >
          <Image
             source={partDetails?.image_url ? {uri: partDetails?.image_url} : partDetails?.partslogo}
            style={styles.productImage}
            resizeMode="contain"
          />
        </View>
 
        {/* PRODUCT INFO */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
            Product Information
          </Text>

          {[
            { label: 'Part Number', value: partDetails?.part_number },
            { label: 'Description', value: partDetails?.description },
            { label: 'Manufacturer Code', value: partDetails?.manufacturer_code },
            {
              label: 'Manufacturer Description',
              value: partDetails?.manufacturer_description,
            },
            //  { label:'Unit Price', value: `US$${partDetails?.unit_price ?? 0}` },
            { label: 'Net Price', value: `US$${partDetails?.net_price || 0}` },
            // {
            //   label: 'Extended Price',
            //   value: `US$${extendedPrice}`,
            // },
            {
              label: 'Quantity On Hand',
              value: `${partDetails?.quantity_on_hand ?? 0} in Stock`,
            },
          ].map((field, index) => (
            <View key={index} style={styles.fieldRow}>
              <Text style={styles.label}>{field.label}:</Text>
              <Text style={styles.value}>{field.value || '-'}</Text>
            </View>
          ))}
        </View>
 
        {/* MANUALS */}
        {/* <View style={styles.section}>
          <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
            Product Detail Manual(s)
          </Text>
        </View>
 
        <View style={styles.manualThumbNailContainer}>
          <Text style={styles.manualTextStyle}>No Manuals Found</Text>
        </View> */}
      </ScrollView>
    </View>
  );
};
 
export default PartsDetails;
 
const styles = StyleSheet.create({
  manualTextStyle: {textAlign:'center',
    color:'#ccc',  },
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
 
  /* 🔑 THIS IS CRITICAL */
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
 
  imageContainer: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
 
  productImage: {
    width: '70%',
    height: '70%',
  },
 
  section: {
    paddingHorizontal: 8,
    marginTop: 8,
  },
 
  sectionTitle: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
fieldRow: {
  flexDirection: 'row',
  justifyContent: 'center',   // 👈 center horizontally
  alignItems: 'center',
  paddingVertical: 4,
},
  label: {
    width: 160,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
    letterSpacing: 0.5,
  },
 
  value: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
 
  manualThumbNailContainer: {
    flexDirection: 'row',
    marginLeft: 10,
    marginTop: 5,
    alignSelf:'center'
  },
 
  manualThumbNail: {
    width: 40,
    height: 40,
    marginRight: 8,
  },
 
  footer: {
    marginTop: 10,
    paddingHorizontal: 12,
  },
 
  footerText: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
 
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
    header: {
      flexDirection: FlexProps.DIRECTIONROW,
      alignItems: alignProps.ITEMSCENTER,
      backgroundColor: Colors.white,
      borderBottomWidth: 2,
      borderBottomColor: Colors.blue7,
    },
    headerTitle: {
      fontFamily: theme.fontFamily.medium,
      color: Colors.black,
      letterSpacing: 0.5,
      fontSize:theme.fontSize.px17
    },
 
  cancelButton: {
    width: '45%',
    height: 37,
    backgroundColor: Colors.white,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
 
  buttonText2: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  },
  padding8: {
    padding: 5,
    marginRight:5
},
  pressedOpacity: {
    opacity: 0.5,
  },
});
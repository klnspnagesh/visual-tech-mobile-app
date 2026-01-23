import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
 
import {
  alignProps,
  FlexProps,
  FontsFamily,
  JustifyContentProps,
  LettersSpacing,
} from '../../utils/Values';
 
import Colors from '../../utils/Colors';
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
 
const PartsDetails = ({ navigation, route }) => {
  const partDetails = route?.params || {};
  const {cartCounter} = useTabData();
 console.log(partDetails,'partDetailspartDetails')
  const { width, height } = useWindowDimensions();
  const isSmallScreen = width < 375;
  const isLandscape = width > height;

  const sectionTitleSize = isSmallScreen ? 16 : 18;
  const logo = partDetails?.partslogo ? { uri: `file://${partDetails?.partslogo}` } : require('../../assets/Images/nlogo.png')  
  const extendedPrice = partDetails?.net_price * cartCounter?.[partDetails?.part_number]?.count ?? partDetails?.unit_price * cartCounter?.[partDetails?.part_number]?.count ?? 0
  return (
    <View style={styles.container}>
      {/* 🔒 Fixed Header */}
      <DynamicScreenHeader
        navigation={navigation}
        headerTitle="Part Details"
      />
 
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
             source={logo}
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
            // { label: 'Net Price', value: `US$${partDetails?.net_price ?? 0}` },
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
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
            Product Detail Manual(s)
          </Text>
        </View>
 
        <View style={styles.manualThumbNailContainer}>
          <Text style={styles.manualTextStyle}>No Manuals Found</Text>
        </View>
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
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  },
 
  fieldRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: 'flex-start',
    paddingVertical: 3,
  },
 
  label: {
    width: 160,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
    letterSpacing: 0.5,
  },
 
  value: {
    flex: 1,
    fontFamily: FontsFamily.SOFIAPRO,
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
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  },
 
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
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
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
  },
});
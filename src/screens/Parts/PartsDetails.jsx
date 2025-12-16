import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { alignProps, FlexProps, FontsFamily, increaseIconSize, JustifyContentProps, LettersSpacing } from '../../utils/Values';
import Colors from '../../utils/Colors';
import { useFontSize } from '../../components/FontSizeContext';
import LaborIcon from '../../assets/Images/Technician.svg';
import MiscIcon from '../../assets/Images/miscoutline.svg';
import Strings from '../../utils/Strings';
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import DynamicButton from '../../components/DynamicButton';

const { width } = Dimensions.get('window');

const PartsDetails = ({ navigation, route }) => {

  const partDetails = route?.params
  console.log(partDetails,'partDetailspartDetails')
  const { iconSize } = useFontSize();
  const btnSizeValue = increaseIconSize(20, iconSize);

  const isSmallScreen = width < 375;
  const fontSize = isSmallScreen ? 14 : 16;
  const sectionTitleSize = isSmallScreen ? 16 : 18;

  return (
    <View style={styles.container}>
      <DynamicScreenHeader navigation={navigation} headerTitle={'Part Details'}/>
     <>
      <View style={styles.imageContainer}>
        <Image
         source={require('../../assets/Images/nlogo.png')}
          style={{ width: '70%', height: '70%' }}
          resizeMode="contain"
        />

      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
          Product Information
        </Text>

        {[
          { label: 'Part Number', value: partDetails?.part_number },
          { label: 'Description', value: partDetails?.description },
          { label: 'Manufacturer Code', value: partDetails?.manufacturer_code },
          { label: 'Manufacturer Description', value: partDetails?.manufacturer_description },
          { label: 'Net Price', value: `US$${partDetails?.net_price ?? 0}` },
          { label: 'Extended Price', value: `US$${partDetails?.extended_price ?? 0}` },
          { label: 'Quantity On Hand', value: `${partDetails?.quantity_on_hand} in Stock` },
        ].map((field, index) => (
          <View key={index} style={styles.fieldRow}>
            <Text style={styles.label}>{field.label}:</Text>
            <Text
              style={
                styles.value
              }
            >
              {field.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
          Product Detail Manual(s)
        </Text>
      </View>
      <View style={styles.manualThumbNailContainer}>
        <Image
          source={require('../../assets/Images/pdfimg.jpg')}
          style={styles.manualThumbNail}
          resizeMode="contain"
        />
        <Image
          source={require('../../assets/Images/pdfimg.jpg')}
          style={styles.manualThumbNail}
          resizeMode="contain"
        />
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { fontSize: fontSize }]}>
          Need other Items?
        </Text>
      </View>


     <View style={styles.buttons}>
  <DynamicButton
    title={Strings.ADDLABOUR}
    Icon={LaborIcon}
    btnSizeValue={btnSizeValue}
    onPress={() => console.log('Add Labour pressed')}
    style={{
      container: styles.cancelButton,     
      text: styles.buttonText2,        
      icon: { marginLeft: 8 },           
    }}
  />

  <DynamicButton
    title={Strings.MISCELLANEOUS}
    Icon={MiscIcon}
    btnSizeValue={btnSizeValue}
    onPress={() => console.log('Misc pressed')}
    style={{
      container: styles.cancelButton,
      text: styles.buttonText2,
      icon: { marginLeft: 8 },
    }}
  />
</View>

    </>
       {/* <View style={styles.floatingContainer}>
                   <CartItemCounter 
                   
                   handleAddPress={()=>{}}
                   handleDecrement={()=>{}}
                   handleDelete={()=>{}}
                   handleIncrement={()=>{}}
                   handleManualChange={()=>{}}
                    value={0}
     
                   
                   />
                 </View> */}
      {/* <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => console.log('Floating icon pressed')}>
          <View style={{justifyContent:'center',alignItems:'center',flex:1}}>
      <CartItemCounter/>
        </View>
      </TouchableOpacity> */}

    </View>
  );
};

export default PartsDetails;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: 0.5
  },
  imageContainer: {
    height: 200,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  section: {
    borderRadius: 12,
    paddingHorizontal: 5,
  },
  sectionTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    paddingHorizontal: 8
  },
  fieldRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: 'flex-start',
    paddingVertical: 3,
  },
  label: {
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
    width: 160,
    paddingHorizontal: 10,
    letterSpacing: 0.5
  },
  value: {
    flex: 1,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
    letterSpacing: 0.5
  },
  footer: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 12,
  },
  footerText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 3,
  },
  cancelButton: {
    width: '45%',
    backgroundColor: Colors.white,
    height: 37,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    borderBottomWidth: 3,
  },
  cancelViewBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  buttonText2: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
  },
  floatingButton: {
    position: 'absolute',
    bottom: 50,
    right: 0,
    height: 50,
    width: 50,
    borderRadius: 25,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    zIndex: 999,
  },
  floatingIcon: {
    width: 28,
    height: 28,
    tintColor: Colors.white,
  },
    floatingContainer: {
    position: 'absolute',
    bottom: '40%',
    right: 5,
  },
  manualThumbNail:{ height: 40, width: 40 },
  manualThumbNailContainer:{ marginLeft: 10, flexDirection: 'row', marginTop: 3 }
});
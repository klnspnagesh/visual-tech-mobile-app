
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  Pressable
} from 'react-native';
import {theme} from '../../theme';
import { alignProps, FlexProps, JustifyContentProps } from '../../utils/Values';
import Colors from '../../utils/Colors';
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import Strings from '../../utils/Strings';
import LaborIcon from '../../assets/Images/Technician.svg';
import MiscIcon from '../../assets/Images/miscoutline.svg';
import DynamicButton from '../../components/DynamicButton';
import { labor_test_ids } from '../../utils/AutomationTestId';

const { width } = Dimensions.get('window');

const LaborDetails = ({ navigation }) => {
  const isSmallScreen = width < 375;
  const fontSize = isSmallScreen ? 14 : 16;
  const sectionTitleSize = isSmallScreen ? 16 : 18;
  const btnSizeValue = 20;

  const labor = {
    serviceCategory: 'Hot Side Labor',
    serviceName: 'Input Value',
    serviceCategoryField: 'Security',
    serviceStatus: 'Active',
    code: 'TSGKR',
    description: 'Upfront payment made to secure services or products, ensuring commitment and facilitating order processing',
    equipmentItem: 'No',
    type: '-',
    totalHours: 'n/a',
    cost: 250.00,
    mediaUrl: 'labor.com/mediaurl',
    createdAt: '01/09/2025 01:18 PM',
    updatedAt: '01/09/2025 01:18 PM',
    manual: {
      fileName: 'file_name',
      date: 'today_date',
      size: 'file_size',
    },
  };

  const renderHeader = () => (
    <>
      <View style={{ flexDirection: 'row' }}>
        <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
          Service category
        </Text>
        {/* <Text style={[styles.value, { fontSize: fontSize }]}>
          {labor.serviceCategory}
        </Text> */}
      </View>

      {/* Service Information */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
          Service Information
        </Text>
        {[
          { label: 'Service Name', value: labor.serviceName },
          { label: 'Service Category', value: labor.serviceCategoryField },
          { label: 'Service Status', value: labor.serviceStatus, color: '#00C853' },
          { label: 'Code', value: labor.code },
          { label: 'Description', value: labor.description },
        ].map((field, index) => (
          <View key={index} style={styles.fieldRow}>
            <Text style={[styles.label, { fontSize: fontSize - 2 }]}>
              {field.label}:
            </Text>
            <Text
              style={[
                styles.value,
                { fontSize: fontSize - 2 }
              ]}
            >
              {field.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Equipment Item */}
      <View style={styles.section}>
        {[{ label: 'Equipment Item', value: labor.equipmentItem },
        { label: 'Type', value: labor.type },
        { label: 'Total Hours', value: labor.totalHours },
        { label: 'Cost', value: `US$${labor.cost.toFixed(2)}` },
        { label: 'Media URL', value: labor.mediaUrl, color: '#007AFF' },
        { label: 'Created At', value: labor.createdAt },
        { label: 'Updated At', value: labor.updatedAt },
        ].map((field, index) => (
          <View key={index} style={styles.fieldRow}>
            <Text style={[styles.label, { fontSize: fontSize - 2 }]}>
              {field.label}:
            </Text>
            <Text
              style={[
                styles.value, { fontSize: fontSize - 2 }

              ]}
            >
              {field.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Labor Manual */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
          Labor Manual
        </Text>
      </View>

      {/* Need Parts? */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { fontSize: fontSize }]}>
          Need other items?
        </Text>
       <View style={styles.buttons}>
  <DynamicButton
  testID={labor_test_ids.labor_details_add_parts}
  accessible={true}
  accessibilityLabel={labor_test_ids.labor_details_add_parts}
    title={Strings.ADDPARTS}
    Icon={LaborIcon}  // or PartIcon if you have a specific icon
    btnSizeValue={btnSizeValue}
    onPress={() => {}}
    style={{
      container: styles.cancelButton,
      text: styles.buttonText2,
      icon: { marginLeft: 8 },
    }}
  />

  <DynamicButton
   testID={labor_test_ids.labor_details_miscellaneous}
   accessible={true}
   accessibilityLabel={labor_test_ids.labor_details_miscellaneous}
    title={Strings.MISCELLANEOUS}
    Icon={MiscIcon}
    btnSizeValue={btnSizeValue}
    onPress={() => {}}
    style={{
      container: styles.cancelButton,
      text: styles.buttonText2,
      icon: { marginLeft: 8 },
    }}
  />
</View>
      </View>
    </>
  );

  return (
    <View style={styles.container}>

      <DynamicScreenHeader navigation={navigation} headerTitle={'Labor Details'} />

      <FlatList
        data={[]}
        keyExtractor={() => 'empty'}
        ListHeaderComponent={renderHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        ListEmptyComponent={<View />}
      />
    </View>
  );
};

export default LaborDetails;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    backgroundColor: '#f9f9f9',
  },
  headerTitle: {
    fontWeight: '600',
    color: '#000',
  },
  section: {
    marginTop: 8
  },
  sectionTitle: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  fieldRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 8,
    justifyContent: 'space-between',
  },
  // A column of at least 160 that widens for large text instead of breaking
  // words; the value drops below it when both no longer fit on one line.
  label: {
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
    minWidth: 160,
  },
  value: {
    flex: 1,
    minWidth: 120,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular
  },
  footer: {
    marginTop: 16,
  },
  footerText: {
    fontWeight: '600',
    color: Colors.black,
  },
  footerLink: {
    fontWeight: '600',
    color:Colors.blue7,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
  cancelButton: {
    width: '48%',
    backgroundColor: Colors.white,
    minHeight: 37,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
  },
  cancelViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText2: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  }
});
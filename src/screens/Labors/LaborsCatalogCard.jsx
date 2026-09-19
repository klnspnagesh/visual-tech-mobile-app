import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
} from 'react-native';
import Colors from '../../utils/Colors';
import { SubNavigation } from '../../navigation/SubNavigation';
import { LABORDETAILS } from '../../utils/constants';
import {theme} from '../../theme';
import { alignProps, FlexProps } from '../../utils/Values';
import { labor_test_ids } from '../../utils/AutomationTestId';

const { width } = Dimensions.get('window');

const LaborsCatalogCard = ({ product, navigation, cardId = 0 }) => {

  const isSmallScreen = width < 375;
  const fontSize = isSmallScreen ? 14 : 15;
  const titleSize = 18 //isSmallScreen ? 18 : 18;

  const item = {
    name: 'Chain Sprocket',
    sku: 'TOSH123454329 - Toshiba',
    serialNumber: '522332223',
    price: 60.5,
    stock: 20,
    warehouse: 'Chicago Warehouse 3PL',
    ...product,
  };
  const handleLaborDetails = () => {
    SubNavigation({
      to: LABORDETAILS,
      params: {},
      navigation: navigation,
    });
  }
  return (
    <Pressable
      testID={labor_test_ids.labor_catalog_card(cardId)}
      accessible={true}
      accessibilityLabel={labor_test_ids.labor_catalog_card(cardId)}
      onPress={handleLaborDetails}>
      <View style={styles.card}>

        <View style={styles.content}>

          <Text style={[styles.title, { fontSize: titleSize }]}>
            New Subscription
          </Text>

          <Text style={[styles.subtitle, { fontSize: fontSize - 2 }]}>
            Set up
          </Text>

          <Text style={[styles.subtitle]}>
            Active
          </Text>
          <Text style={[styles.subtitle]}>
            Description : Initial Configuration of services of new client
          </Text>

          <Text style={[styles.price, { fontSize: titleSize }]}>
            US$ {item.price.toFixed(2)}
          </Text>

          <Text style={[styles.warehouse, { fontSize: fontSize - 2 }]}>
            Total hrs : n/a
          </Text>
        </View>
      </View>
    </Pressable>
  );
};

export default LaborsCatalogCard;

const styles = StyleSheet.create({
  card: {
    flexDirection:FlexProps.DIRECTIONROW,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1.5,
    borderColor: Colors.tochableColor,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
  },
  content: {
    flex: 1,
  },
  title: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  subtitle: {
    color: '#666',
    marginBottom: 4,
  },
  price: {
  fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    marginTop: 8,
  },
  stock: {
    color: '#00C853',
    fontFamily: theme.fontFamily.medium,
    marginTop: 4,
  },
  warehouse: {
    color: '#666',
    marginTop: 4,
  },
});
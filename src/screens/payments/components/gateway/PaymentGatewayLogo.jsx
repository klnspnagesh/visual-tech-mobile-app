import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';

// Brand mark for a payment gateway (integration_third_party.integration_code). Unknown gateways get
// a generic card mark, so a new gateway added to the Visual Tech Payment package still renders.
// Mirrors visual-tech-web's payment_gateway_logo.js.
const ICONS = {
  paypal: 'logo-paypal',
};

const PaymentGatewayLogo = ({ provider, size = theme.iconSize.sm, color = Colors.black3 }) => (
  <Icon name={ICONS[provider] ?? 'card-outline'} size={size} color={color} />
);

export default PaymentGatewayLogo;

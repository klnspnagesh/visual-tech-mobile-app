import 'react-native-get-random-values';

// Hermes has no built-in TextEncoder/TextDecoder — letterparser (.eml preview)
// needs it to decode base64-encoded MIME body parts.
if (typeof global.TextEncoder === 'undefined' || typeof global.TextDecoder === 'undefined') {
  const {TextEncoder, TextDecoder} = require('text-encoding');
  global.TextEncoder = global.TextEncoder || TextEncoder;
  global.TextDecoder = global.TextDecoder || TextDecoder;
}

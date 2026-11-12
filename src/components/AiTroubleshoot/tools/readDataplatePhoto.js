// Reads a photo the technician added to an AI conversation the way the
// equipment screen reads a dataplate scan: the on-device OCR (ML Kit,
// DataplateOcr on Android and iOS), then the dataplate parser. What it finds -
// serial and model - is what the conversation's "which work order?" lookup
// searches on (conversationWorkOrders), so a photo of the plate is enough to
// find the equipment's work order. Photos that are not a dataplate give
// nothing, which is fine: the AI still sees the photo itself.

import { NativeModules } from 'react-native';
import { analyzeDataplate } from '../../../utils/DataplateAnalyzer';

const { DataplateOcr } = NativeModules;

// { serial, model, manufacturer } with whichever were found, or null.
export const readDataplatePhoto = async path => {
  if (!path || !DataplateOcr?.recognizeText) return null;
  try {
    const result = await DataplateOcr.recognizeText(path.startsWith('file://') ? path : `file://${path}`);
    const text = result?.text || '';
    if (!text.trim()) return null;
    // Not the best-effort variant: its loose guesses would send the lookup
    // after words that are not a serial or a model.
    const { fields = {} } = analyzeDataplate(text);
    const found = {
      serial: String(fields.serialNumber || '').trim(),
      model: String(fields.model || '').trim(),
      manufacturer: String(fields.manufacturerName || '').trim(),
    };
    return found.serial || found.model ? found : null;
  } catch (err) {
    console.error('[AI] reading the photo failed:', err?.message);
    return null;
  }
};

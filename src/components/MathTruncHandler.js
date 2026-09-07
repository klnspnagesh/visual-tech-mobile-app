import {Platform} from 'react-native';
export const MathTruncHandler = value =>
  !isNaN(value) && isFinite(value) && Platform.OS === 'ios'
    ? Math.trunc(value)
    : value;


export const MathTruncStringHandler = value => {
  if (value === null || value === undefined || value === "") return value;

  const num = Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num)) return value;

  // Return a NUMBER on iOS (strips floats like "82894.0"). Local SQLite lookups
  // (WHERE id = ?) only match a numeric column when bound as a number on iOS — a
  // string param matches nothing. Server request payloads that need string ids
  // must String()-wrap at the call site (see the register regData in
  // AttachmentServices), not here.
  return Platform.OS === "ios" ? Math.trunc(num) : value;
};


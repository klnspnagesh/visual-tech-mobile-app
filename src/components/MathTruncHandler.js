import {Platform} from 'react-native';
export const MathTruncHandler = value =>
  !isNaN(value) && isFinite(value) && Platform.OS === 'ios'
    ? Math.trunc(value)
    : value;


export const MathTruncStringHandler = value => {
  if (value === null || value === undefined || value === "") return value;

  const num = Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num)) return value;

  return Platform.OS === "ios" ? Math.trunc(num).toString() : value;
};


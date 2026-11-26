import React from 'react';
import NinePackLogoSvg from '../../assets/Images/9PackLogoV1.svg';
import {ScaleLimit} from '../../theme/ScaleLimit';

// export const NINE_PACK_LOGO_PNG = require('../../assets/Images/nlogo.png');

// The "no company logo" image source (getCompanyLogoSource, getPartsLogoAsync):
// renderers check isNinePackLogo and draw <NinePackLogo> for it. A plain object
// rather than the component, because it goes through useState/setState (which
// would call a function) and navigation params (which must be serializable).
export const NINE_PACK_LOGO = Object.freeze({ninePackLogo: true});
export const isNinePackLogo = source => !!source?.ninePackLogo;

// 9PackLogoV1.svg's artwork only fills the middle of its 44x44 canvas; this
// viewBox crops to it (25:33) so width/height size the logo itself.
// const NinePackLogo = props => <NinePackLogoSvg viewBox="9.5 5.5 25 33" {...props} />;
// Artwork, not an icon: the icon-size setting may shrink it but never grows it
// past the size given, so it can fill a fixed image box without spilling out.
const NinePackLogo = props => (
  <ScaleLimit icon={1}>
    <NinePackLogoSvg viewBox="9.5 5.5 25 33" {...props} />
  </ScaleLimit>
);

export default NinePackLogo;

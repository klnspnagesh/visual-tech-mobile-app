import PartsIcon from '../../../assets/Images/parts_Outline.svg';
import LaborIcon from '../../../assets/Images/Technician.svg';
import MiscIcon from '../../../assets/Images/miscoutline.svg';
import FlatRateIcon from '../../../assets/Images/BoxOpen.svg';

/**
 * Line item types of a proposal section, in display order. One entry drives
 * the type groups (Categories view), the add-items menu and the totals
 * breakdown.
 */
export const PROPOSAL_ITEM_TYPE = {
  PART: 'part',
  FLAT_RATE: 'flat_rate',
  LABOR: 'labor',
  MISC: 'misc',
};

export const PROPOSAL_ITEM_TYPES = [
  {type: PROPOSAL_ITEM_TYPE.PART, groupLabel: 'Parts', totalsLabel: 'Parts', Icon: PartsIcon},
  {type: PROPOSAL_ITEM_TYPE.FLAT_RATE, groupLabel: 'Flat Rate', totalsLabel: 'Flat Rate', Icon: FlatRateIcon},
  {type: PROPOSAL_ITEM_TYPE.LABOR, groupLabel: 'Labors', totalsLabel: 'Labors', Icon: LaborIcon},
  {type: PROPOSAL_ITEM_TYPE.MISC, groupLabel: 'Miscellaneous', totalsLabel: 'Miscellaneous', Icon: MiscIcon},
];

/** Types whose lines are typed in (description + price) instead of picked from a catalog. */
export const MANUAL_ITEM_TYPES = [PROPOSAL_ITEM_TYPE.FLAT_RATE, PROPOSAL_ITEM_TYPE.MISC];

import {equipement_type} from '../../utils/constants';

export const CommonEquipObj = EObject => {
  const getEquipType = value => {
    return equipement_type.find(item => item.key === value);
  };
  console.log(EObject, 'equipmentObject');
  const equipObject = {
    active: 1,
    customer_id: EObject?.customer_id,
    equipment_id: EObject?.equipment_id,
    equipment_type: EObject?.equipment_type,
    name: getEquipType(EObject?.equipment_type)?.value,
    installed_date: EObject?.installed_date || EObject?.installed_date,
    location: EObject?.area_serviced || EObject?.location,
    manufacturer_id: EObject?.manufacturer_no || EObject?.manufacturer_id,
    model_number: EObject?.equipment_model || EObject?.model_number,
    note: EObject?.instructions || EObject?.note,
    sequence_id: 0,
    serial_number: EObject?.serial || EObject?.serial_number,
    unit_reference: '1',
    warranty_date: EObject?.warranty_start_date || EObject?.warranty_date,
  };
  return equipObject;
};

export default CommonEquipObj;

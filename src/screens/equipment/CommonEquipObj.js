import {equipement_type, manufacture_type} from '../../utils/constants';

export const CommonEquipObj = EObject => {
  console.log(EObject.equipment_type, 'keyline0909');
  const getEquipType = key => {
    console.log(equipement_type, key, 'lineiuiui');
    return equipement_type.find(item => item.equipment_type_id === key);
  };

  const getManufType = key => {
    return manufacture_type.find(item => item.manufacturer_id === key);
  };

  const equipObject = {
    active: 1,
    customer_id: EObject?.customer_id,
    equipment_id: EObject?.equipment_id,
    equipment_type: EObject?.equipment_type,
    name: getEquipType(EObject?.equipment_type),
    installed_date: EObject?.installed_date || EObject?.installed_date,
    location: EObject?.area_serviced || EObject?.location,
    manufacturer_id: EObject?.manufacturer_no || EObject?.manufacturer_id,
    model_number: EObject?.equipment_model || EObject?.model_number,
    note: EObject?.instructions || EObject?.note,
    sequence_id: 0,
    manufacturer: getManufType(EObject?.manufacturer_id),
    serial_number: EObject?.serial || EObject?.serial_number,
    unit_reference: '1',
    warranty_date: EObject?.warranty_start_date || EObject?.warranty_date,
  };
  console.log(equipObject, 'equipObject');
  return equipObject;
};

export default CommonEquipObj;

import {
  equipement_type,
  manufacture_type,
  statusArray,
} from '../../utils/constants';

export const CommonEquipObj = EObject => {
  const getEquipType = key => {
    return equipement_type.find(item => item.equipment_code === key);
  };

  const getManufType = key => {
    return manufacture_type.find(item => item.manufacturer_code === key);
  };

  const getStatusType = key => {
    return statusArray.find(item => item.statusId === key);
  };

  const equipObject = {
    active:
      typeof EObject?.active === 'object'
        ? getStatusType(EObject?.active?.statusId)
        : getStatusType(EObject?.active),
    // active: getStatusType(EObject?.active),
    customer_id: EObject?.customer_id,
    equipment_id: EObject?.equipment_id,
    equipment_type: EObject?.equipment_type,
    name: getEquipType(EObject?.equipment_type),
    installed_date: EObject?.installed_date || EObject?.install_date,
    location: EObject?.area_serviced || EObject?.location,
    manufacturer_code: EObject?.manufacturer_no || EObject?.manufacturer_code,
    model_number: EObject?.equipment_model || EObject?.model_number,
    note: EObject?.instructions || EObject?.note,
    sequence_id: 0,
    manufacturer: getManufType(EObject?.manufacturer_code),
    serial_number: EObject?.serial || EObject?.serial_number,
    unit_reference: '1',
    warranty_date: EObject?.warranty_start_date || EObject?.warranty_date,
  };

  return equipObject;
};

export default CommonEquipObj;

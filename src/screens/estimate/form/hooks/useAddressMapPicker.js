import {useCallback, useState} from 'react';
import {openMapsWithPriority} from '../../../../components/molecules/MapUtil';

/**
 * Drives the shared MapModal for an address field.
 *
 *   const picker = useAddressMapPicker(details => setAddress(customerType, details));
 *   picker.open(currentAddressDetails);
 *   <MapModal visible={picker.isVisible} location={picker.location}
 *             onMapSave={picker.save} onClose={picker.close} />
 */
const useAddressMapPicker = onPicked => {
  const [location, setLocation] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  const open = useCallback(async addressDetails => {
    const resolved = await openMapsWithPriority({workOrderData: addressDetails});
    if (resolved) {
      setLocation(resolved);
      setIsVisible(true);
    }
  }, []);

  const close = useCallback(() => setIsVisible(false), []);

  const save = useCallback(
    ({address, city, state, zip, country}) => {
      onPicked?.({
        address: address || '',
        city: city || '',
        state: state || '',
        zip_code: zip || '',
        country: country || '',
        latitude: location?.lat,
        longitude: location?.lng,
      });
      setIsVisible(false);
    },
    [onPicked, location],
  );

  return {location, isVisible, open, close, save};
};

export default useAddressMapPicker;

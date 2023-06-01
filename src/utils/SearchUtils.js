import Strings from './Strings';

export const searchEquipmentFilter = (
  text,
  woListforFilter,
  setWorkOrderList,
  setSearch,
) => {
  const searchResults = text
    ? [...woListforFilter].filter(item => {
        const searchKeys = [
          Strings.EQUIPMENTID,
          Strings.EQUIPMENTNAME,
          Strings.EQUIPMENTTYPE,
          Strings.SERIALNUMBERS,
          Strings.EQUIPMENTMODAL,
        ];
        return searchKeys.some(key => {
          const itemValue = item[key] && item[key].toString().toLowerCase();
          return itemValue && itemValue.includes(text.toLowerCase());
        });
      })
    : woListforFilter;

  setWorkOrderList(searchResults);
  setSearch(text);
};

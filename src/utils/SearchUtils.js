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
          Strings.EQUIPMENTMODAL,
          Strings.SERIALNUMBERS,
          // Strings.EQUIPMENTID,
          // Strings.EQUIPMENTNAME,
          // Strings.EQUIPMENTTYPE,
        ];
        return searchKeys.some(key => {
          const itemValue =
            item[key] != null ? item[key].toString().toLowerCase() : '';
          return itemValue.includes(text.toLowerCase());
        });
      })
    : woListforFilter;

  setWorkOrderList(searchResults);
  setSearch(text);
};

export const searchNotesFilter = (
  text,
  noteListforFilter,
  setNoteList,
  setSearch,
) => {
  const searchResults = text
    ? [...noteListforFilter].filter(item => {
        const searchKeys = [Strings.CONTENT, Strings.TITLE];
        return searchKeys.some(key => {
          const itemValue =
            item[key] != null ? item[key].toString().toLowerCase() : '';
          return itemValue.includes(text.toLowerCase());
        });
      })
    : noteListforFilter;

  setNoteList(searchResults);
  setSearch(text);
};

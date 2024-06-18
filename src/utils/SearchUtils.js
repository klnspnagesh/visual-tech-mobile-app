import Strings from './Strings';

export const searchEquipmentFilter = (
  text,
  woListforFilter,
  setWorkOrderList,
  setSearch,
) => {
  const searchResults = text
    ? [...woListforFilter].filter(item => {
        const searchKeys = [Strings.EQUIPMENTMODAL, Strings.SERIALNUMBERS];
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
  setallNoteList,
  setSearch,
) => {
  const searchResults = text
    ? [...noteListforFilter].filter(item => {
        const searchKeys = [Strings.CONTENT, Strings.TITLE, Strings.NOTES1];
        return searchKeys.some(key => {
          const itemValue =
            item[key] != null ? item[key].toString().toLowerCase() : '';
          return itemValue.includes(text.toLowerCase());
        });
      })
    : noteListforFilter;
  setallNoteList(searchResults);
  setSearch(text);
};

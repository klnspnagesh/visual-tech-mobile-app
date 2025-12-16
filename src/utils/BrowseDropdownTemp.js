import React, {useState, useEffect, forwardRef} from 'react';
import db from '../sqlDatabase/SqliteMainDb';
import CustomSearchDropdown from '../components/CustomSearchDropdown';

const BrowseDropdown = forwardRef(
  (
    {
      browseData,
      validationError,
      onChangeTextUpdate,
      activeDropdownId,
      setActiveDropdownId,
      onDropDownActive,
      openAbove,
      heightHandlerValues,
      isDisabled,
      setdataChanged,
    },
    ref,
  ) => {
    const [dropdownData, setDropdownData] = useState([]);
    const [selectedValue, setSelectedValue] = useState({});

    const fetchData = async browseId => {
      try {
        const sql = `SELECT * FROM browse WHERE browse_id = ?`;
        const params = [browseId];
        db.transaction(tx => {
          tx.executeSql(
            sql,
            params,
            (_tx, result) => {
              if (result.rows.length > 0) {
                const data = result.rows.item(0);
                const parsedData = JSON.parse(data.browse_details);
                setDropdownData(parsedData);
              }
            },
            (_tx, _error) => {},
          );
        });
      } catch (error) {}
    };

    useEffect(() => {
      if (browseData) {
        fetchData(Number(browseData?.browse));
      }
    }, [browseData]);

    return (
      <CustomSearchDropdown
        ref={ref}
        heightHandlerValues={heightHandlerValues}
        isLabelRequired={false}
        data={dropdownData}
        dropDownLabel={browseData?.name}
        dropdownIdLabel={'field_id'}
        dropdownNameLabel={'name'}
        isHighlight={validationError}
        isRequired={browseData?.required}
        value={selectedValue['name'] || browseData?.value}
        placeholder={'Select an option'}
        activeDropdownId={activeDropdownId}
        setActiveDropdownId={setActiveDropdownId}
        onDropDownActive={onDropDownActive}
        pointerEvents={Boolean(activeDropdownId)}
        openAbove={openAbove}
        onItemSelect={item => {
          setSelectedValue(item);
          onChangeTextUpdate(item['name'], browseData);
          setdataChanged(true);
        }}
        isDisabled={isDisabled}
      />
    );
  },
);

export default BrowseDropdown;

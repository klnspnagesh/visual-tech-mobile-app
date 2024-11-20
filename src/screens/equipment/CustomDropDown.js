import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

const CustomDropdown = ({
  data,
  valueField,
  labelField,
  value,
  placeholder,
  onChange,
  renderItem,
  style,
  placeholderStyle,
  selectedTextStyle,
  iconStyle,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredData = data.filter(item =>
    item[labelField].toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const selectedValue = value ? value[valueField] : placeholder;

  return (
    <View style={[style, {position: 'relative'}]}>
      <TouchableOpacity
        style={styles.dropdownHeader}
        onPress={() => setIsOpen(!isOpen)}>
        <Text style={value ? selectedTextStyle : placeholderStyle}>
          {selectedValue ? selectedValue : 'Please enter Manufacturer'}
        </Text>
        {/* Uncomment if you want to add an icon */}
        <Icon
          name={isOpen ? 'arrow-up' : 'arrow-down'}
          //   type="font-awesome"
          style={iconStyle}
        />
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.dropdownContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <FlatList
            data={filteredData}
            nestedScrollEnabled={true}
            keyExtractor={item => item[valueField]}
            renderItem={({item}) => (
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => {
                  onChange(item);
                  setIsOpen(false);
                }}>
                {renderItem(item)}
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  dropdownHeader: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownContainer: {
    maxHeight: 300,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: '#fff',
    // position: 'absolute',
    // zIndex: 1,
  },
  searchInput: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  listItem: {
    padding: 10,
  },
});

export default CustomDropdown;

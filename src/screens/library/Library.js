import React, { useState } from 'react';
import { View, FlatList, Button,Text,TouchableOpacity} from 'react-native';

const data = [
  { id: '1', name: 'Object 1' },
  { id: '2', name: 'Object 2' },
  { id: '3', name: 'Object 3' },
  { id: '4', name: 'Object 4' },
  { id: '5', name: 'Object 5' },
  { id: '6', name: 'Object 6' },
  { id: '7', name: 'Object 7' },
  { id: '8', name: 'Object 8' },
  { id: '9', name: 'Object 9' },
  { id: '10', name: 'Object 10' },
  { id: '11', name: 'Object 11' },
  { id: '12', name: 'Object 12' },
  { id: '13', name: 'Object 13' },
  { id: '14', name: 'Object 14' },
  // ... additional objects
];



const FirstFourItems = ({ items }) => {
  return (

    <FlatList
      data={items}
      renderItem={({ item }) => <Item item={item} />}
      horizontal
      keyExtractor={item => item.id}
    />
   
  );
};

const RemainingItems = ({ items, showRemaining }) => {
  if (!showRemaining) {
    return null;
  }

  return (
    <FlatList
    numColumns={3}
      data={items}
      renderItem={({ item }) => <Item item={item} />}
      keyExtractor={item => item.id}
    />
  );
};

const Item = ({ item }) => {
  return (
    <View style={{ padding: 10}}>
<Text>{item.name}</Text>
    </View>
  );
};

const Library = () => {
  const [showRemaining, setShowRemaining] = useState(false);
  const initialItems = data.slice(0, 4);
  const remainingItems = data.slice(4);

  const handleButtonClick = () => {
    setShowRemaining(!showRemaining);
  };

  const buttonText = showRemaining ? 'Show Less' : 'Show More';

  return (
    <View style={{ flex: 1 }}>
      <View style={{flexDirection:'row'}}>
      <FirstFourItems items={initialItems} />
      <TouchableOpacity onPress={handleButtonClick}>
      <Text>hi</Text>
      </TouchableOpacity>
      </View>
    

      <View>
      <RemainingItems items={remainingItems} showRemaining={showRemaining} />
      <TouchableOpacity onPress={handleButtonClick}>
      <Text>close</Text>
      </TouchableOpacity>
      </View>
    
    </View>
  );
};

export default Library;

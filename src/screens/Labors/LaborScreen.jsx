import { ScrollView, StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import DynamicScreenHeader from '../../components/DynamicScreenHeader'
import Search from '../workorder/search/Search'
import Strings from '../../utils/Strings'
import Colors from '../../utils/Colors'
import { FontsFamily, SearchDimensions } from '../../utils/Values'
import LaborsCatalogCard from './LaborsCatalogCard'


const LaborScreen = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.container}>
      <DynamicScreenHeader navigation={navigation} headerTitle={'Labor Catalog'} />
      <View style={{ marginTop: 6 }}>
        <Search
          // onChangeText={text => searchFilterFunction(text)}
          placeholder={Strings.CatalogSearch}
          // value={search}
          borderWidth={1}
          borderColor={Colors.gray4}
          elevation={5}
          width={SearchDimensions.WIDTH98}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.white}
          inputStyle={{
            fontFamily: FontsFamily.SOFIAPROMEDIUM,
            fontSize: 15,
            height: 42,
            marginTop: 2,
          }}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
      </View>
      <ScrollView style={{ marginTop: 10, width: '98%', alignSelf: 'center' }}>
        <LaborsCatalogCard navigation={navigation} />
        <LaborsCatalogCard navigation={navigation} />
        <LaborsCatalogCard navigation={navigation} />
        <LaborsCatalogCard navigation={navigation} />
      </ScrollView>
    </SafeAreaView>
  )
}

export default LaborScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
})
import { View, Text } from 'react-native'
import React from 'react'
import Strings from '../../../../utils/Strings'

const NoRelatedSteps = () => {
  return (
            <View>
              <Text>{Strings.NORELATEDSTEPS}</Text>
            </View>
          
  )
}

export default React.memo(NoRelatedSteps)
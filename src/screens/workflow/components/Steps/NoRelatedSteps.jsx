import React from 'react'
import Strings from '../../../../utils/Strings'
import EmptyListView from '../../../../components/molecules/EmptyListView'

const NoRelatedSteps = () => {
  return <EmptyListView message={Strings.NORELATEDSTEPS} />
}

export default React.memo(NoRelatedSteps)
import React from 'react';
import {
  ContentTypes,
} from '../../utils/constants';
import YesNoSelectionComponent from './components/Steps/YesNoSelectionComponent';
import ContentTypeComponent from './components/Steps/ContentTypeComponent';
import CompleteFormComponent from './components/Steps/CompleteFormComponent';
import TableComponent from './components/Steps/TableComponent';
import MultipleChoiceComponent from './components/Steps/MultipleChoiceComponent';
import WorkFlowCreateEquipmentComponent from './components/Steps/WorkFlowCreateEquipmentComponent';
import CheckBoxTypeComponent from './components/Steps/CheckBoxTypeComponent';
import CreateSeriesComponent from './components/Steps/CreateSeriesComponent';
import SignatureComponent from './components/Steps/SignatureComponent';
import NoRelatedSteps from './components/Steps/NoRelatedSteps';
import NumericTypeComponent from './components/Steps/NumericTypeComponent';



const WorkFlowSteps = ({item,
  selectedSection,
  handleCheckbox,
  navigation,
  route,
  sono,
  completeStepLevel,
  replaceWorkflowStep,
  completeworkflowLevel,
 }) => {
  const { CONTENT_TYPE, NUMERIC, COMPLETEFORM, TABLE, MULTIPLECHOICE, YESNO, CREATEEQUIPMENT, CHECKBOX, CREATESERIES, SIGNATURE } = ContentTypes
  switch (item.type) {
    case CONTENT_TYPE:
      return <ContentTypeComponent
        handleCheckbox={handleCheckbox}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        it={selectedSection}
        replaceWorkflowStep={replaceWorkflowStep}


      />
    case NUMERIC:
      return <NumericTypeComponent

        handleCheckbox={handleCheckbox}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        it={selectedSection}
        replaceWorkflowStep={replaceWorkflowStep}


      />
    case COMPLETEFORM:
      return <CompleteFormComponent
        handleCheckbox={handleCheckbox}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        it={selectedSection}
        replaceWorkflowStep={replaceWorkflowStep}

      />
    case TABLE:

      return <TableComponent
        handleCheckbox={handleCheckbox}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        it={selectedSection}
        replaceWorkflowStep={replaceWorkflowStep}

      />
    case MULTIPLECHOICE:
      return <MultipleChoiceComponent
        completeStepLevel={completeStepLevel}
        handleCheckbox={handleCheckbox}
        it={selectedSection}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        replaceWorkflowStep={replaceWorkflowStep}


      />
    case YESNO:

      return <YesNoSelectionComponent

        completeStepLevel={completeStepLevel}
        it={selectedSection}
        item={item}
        handleCheckbox={handleCheckbox}
        navigation={navigation}
        route={route}
        sono={sono}
        replaceWorkflowStep={replaceWorkflowStep}
      />
    case CREATEEQUIPMENT:
      return <WorkFlowCreateEquipmentComponent
        handleCheckbox={handleCheckbox}
        it={selectedSection}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        replaceWorkflowStep={replaceWorkflowStep}

      />
    case CHECKBOX:

      return <CheckBoxTypeComponent
        handleCheckbox={handleCheckbox}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        it={selectedSection}
        replaceWorkflowStep={replaceWorkflowStep}

      />
    case CREATESERIES:
      return <CreateSeriesComponent
        handleCheckbox={handleCheckbox}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        it={selectedSection}
        replaceWorkflowStep={replaceWorkflowStep}

      />
    case SIGNATURE:

      return <SignatureComponent
        handleCheckbox={handleCheckbox}
        item={item}
        navigation={navigation}
        route={route}
        sono={sono}
        completeStepLevel={completeStepLevel}
        it={selectedSection}
        replaceWorkflowStep={replaceWorkflowStep}
        completeworkflowLevel={completeworkflowLevel}

      />

    default:
      return <NoRelatedSteps />
  }

}

export default React.memo(WorkFlowSteps);

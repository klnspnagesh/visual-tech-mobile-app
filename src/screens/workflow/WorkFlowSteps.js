import React from 'react';
import {ContentTypes} from '../../utils/constants';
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
import useWorkflowStore from './WorkflowStore/stores/workflowStore';

const WorkFlowSteps = React.memo(
  ({
    stepId,
    selectedSection,
    handleCheckbox,
    navigation,
    route,
    sono,
    completeStepLevel,
    replaceWorkflowStep,
    completeworkflowLevel,
  }) => {
    // ✅ Subscribe only to this step
    const step = useWorkflowStore(state => state.stepsById[stepId]);

    if (!step) return null;

    const {
      CONTENT_TYPE,
      NUMERIC,
      COMPLETEFORM,
      TABLE,
      MULTIPLECHOICE,
      YESNO,
      CREATEEQUIPMENT,
      CHECKBOX,
      CREATESERIES,
      SIGNATURE,
    } = ContentTypes;

    switch (step.type) {
      case CONTENT_TYPE:
        return (
          <ContentTypeComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case NUMERIC:
        return (
          <NumericTypeComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case COMPLETEFORM:
        return (
          <CompleteFormComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case TABLE:
        return (
          <TableComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case MULTIPLECHOICE:
        return (
          <MultipleChoiceComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case YESNO:
        return (
          <YesNoSelectionComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case CREATEEQUIPMENT:
        return (
          <WorkFlowCreateEquipmentComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case CHECKBOX:
        return (
          <CheckBoxTypeComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case CREATESERIES:
        return (
          <CreateSeriesComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
            }}
          />
        );
      case SIGNATURE:
        return (
          <SignatureComponent
            handleCheckbox={handleCheckbox}
            item={step}
            it={selectedSection}
            {...{
              navigation,
              route,
              sono,
              completeStepLevel,
              replaceWorkflowStep,
              completeworkflowLevel
            }}
          />
        );
      default:
        return <NoRelatedSteps />;
    }
  },
);

export default React.memo(WorkFlowSteps);

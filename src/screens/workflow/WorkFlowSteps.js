import React, { useCallback } from 'react';
import { shallow } from 'zustand/shallow';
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
import AddWarrantyComponent from './components/Steps/AddWarrantyComponent';
import NoRelatedSteps from './components/Steps/NoRelatedSteps';
import NumericTypeComponent from './components/Steps/NumericTypeComponent';
import useWorkflowDataStore from './WorkflowStore/stores/WorkflowDataStore';
import CollectPaymentComponent from './components/Steps/CollectPaymentComponent';
import AddPartsComponent from './components/Steps/AddPartsComponent';
import CreateContactComponent from './components/Steps/CreateContactComponent';
import { workflowFeature } from './WorkflowParent';
import EmptyListView from '../../components/molecules/EmptyListView';
import Strings from '../../utils/Strings';

const WorkFlowSteps = React.memo(
  ({
    stepId,
    navigation,
    route,
    sono,
    assignmentId,
  }) => {
    const step = useWorkflowDataStore(
      useCallback(
        (state) => state.stepsById[stepId] || null,
        [stepId]
      ),
      shallow
    );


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
      COLLECTPAYMENT,
      ADDWARRENTY,
      ADDPARTS,
      CREATECONTACT
    } = ContentTypes;

    // Form, parts, payment and warranty steps need a work order (PDF forms, ERP cart,
    // invoice, warranty claim): on an estimate they show a note instead (WorkflowParent features)
    const needsWorkOrder =
      (step.type === COMPLETEFORM && !workflowFeature('forms')) ||
      ([COLLECTPAYMENT, ADDWARRENTY, ADDPARTS].includes(step.type) && !workflowFeature('parts'));
    if (needsWorkOrder) {
      return <EmptyListView message={Strings.STEP_NOT_ON_ESTIMATE} />;
    }

    switch (step.type) {
      case CONTENT_TYPE:
        return (
          <ContentTypeComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case NUMERIC:
        return (
          <NumericTypeComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case COMPLETEFORM:
        return (
          <CompleteFormComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case TABLE:
        return (
          <TableComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case MULTIPLECHOICE:
        return (
          <MultipleChoiceComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case YESNO:
        return (
          <YesNoSelectionComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case CREATEEQUIPMENT:
        return (
          <WorkFlowCreateEquipmentComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case CHECKBOX:
        return (
          <CheckBoxTypeComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case CREATESERIES:
        return (
          <CreateSeriesComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case SIGNATURE:
        return (
          <SignatureComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case COLLECTPAYMENT:
        return (
          <CollectPaymentComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case ADDWARRENTY:
        return (
          <AddWarrantyComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case ADDPARTS:
        return (
          <AddPartsComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      case CREATECONTACT:
        return (
          <CreateContactComponent
            item={step}
            {...{
              navigation,
              route,
              sono,
              assignmentId
            }}
          />
        );
      default:
        return <NoRelatedSteps />;
    }
  },
);

export default WorkFlowSteps;

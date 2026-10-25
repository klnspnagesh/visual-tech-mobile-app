import {
  isUnlinkedCompleteFormStep,
  splitUnlinkedCompleteFormSteps,
} from '../src/utils/unlinkedFormSteps';

// A work order step row as the server sends it: the step template sits in attribute[0]
const woStep = (id, meta, asString = false) => ({
  work_order_workflow_step_id: id,
  attribute: asString ? JSON.stringify([meta]) : [meta],
});

describe('isUnlinkedCompleteFormStep', () => {
  it('flags a Complete Form step with no master form', () => {
    expect(isUnlinkedCompleteFormStep(woStep(1, { step_type: 'Complete Form' }))).toBe(true);
    expect(isUnlinkedCompleteFormStep(woStep(1, { step_type: 'Complete Form', master_form: [] }))).toBe(true);
    expect(isUnlinkedCompleteFormStep(woStep(1, { step_type: 'Complete Form', master_form: '[]' }, true))).toBe(true);
    expect(isUnlinkedCompleteFormStep(woStep(1, { step_type: 'Complete Form', master_form: [{}] }))).toBe(true);
  });

  it('keeps a Complete Form step with a linked form', () => {
    const meta = { step_type: 'Complete Form', master_form: [{ master_form_id: 7 }] };
    expect(isUnlinkedCompleteFormStep(woStep(1, meta))).toBe(false);
    expect(isUnlinkedCompleteFormStep(woStep(1, meta, true))).toBe(false);
    expect(
      isUnlinkedCompleteFormStep(
        woStep(1, { step_type: 'Complete Form', master_form: JSON.stringify({ master_form_id: 7 }) }),
      ),
    ).toBe(false);
  });

  it('keeps other step types and rows without step details', () => {
    expect(isUnlinkedCompleteFormStep(woStep(1, { step_type: 'Signature' }))).toBe(false);
    expect(isUnlinkedCompleteFormStep({ work_order_workflow_step_id: 1, step_complete: 1 })).toBe(false);
    expect(isUnlinkedCompleteFormStep({ work_order_workflow_step_id: 1, attribute: '[]' })).toBe(false);
    expect(isUnlinkedCompleteFormStep({ work_order_workflow_step_id: 1, attribute: 'not json' })).toBe(false);
    expect(isUnlinkedCompleteFormStep(null)).toBe(false);
  });

  it('reads template (workflow_step) rows directly', () => {
    expect(isUnlinkedCompleteFormStep({ workflow_step_id: 3, step_type: 'Complete Form', master_form: null })).toBe(true);
    expect(
      isUnlinkedCompleteFormStep({ workflow_step_id: 3, step_type: 'Complete Form', master_form: '[{"master_form_id":4}]' }),
    ).toBe(false);
  });
});

describe('splitUnlinkedCompleteFormSteps', () => {
  it('splits rows into kept and dropped', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const linked = woStep(1, { step_type: 'Complete Form', master_form: [{ master_form_id: 7 }] });
    const unlinked = woStep(2, { step_type: 'Complete Form' });
    const other = woStep(3, { step_type: 'Yes/No' });

    const { kept, dropped } = splitUnlinkedCompleteFormSteps([linked, unlinked, other], 'test');

    expect(kept).toEqual([linked, other]);
    expect(dropped).toEqual([unlinked]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('passes empty or missing input through', () => {
    expect(splitUnlinkedCompleteFormSteps([], 'test')).toEqual({ kept: [], dropped: [] });
    expect(splitUnlinkedCompleteFormSteps(undefined, 'test')).toEqual({ kept: [], dropped: [] });
  });
});

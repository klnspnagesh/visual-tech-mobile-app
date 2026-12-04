// Editing the workflow an AI conversation generated, by hand: its name, each
// step's wording, a drop-down's options, an input field's unit, the photo
// setting, the order, and adding or removing steps (at the top or under an
// answer that opens them). Opened from AiWorkflowViewModal, in its window.
//
// The rules are the ones Settings > Workflows applies, and the server checks
// them again (.../workflow/edit): a name, at least one step, a name on every
// step, at least one option on a drop-down. Only the simple step types are
// added or edited here; forms, series, signatures and the rest stay as they
// are and are edited in Settings > Workflows. A step with something recorded
// on it - or tied to one - is locked: the server keeps it as it is whatever
// is sent, so it cannot be changed, moved or removed here either.
//
// Saving sends the whole tree (toEditTree): kept steps by id with only what
// changed, new steps in full. Steps left out are removed.

import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import CloseXIcon from '../../assets/Images/CloseX.svg';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { ai_troubleshoot_test_ids as ids } from '../../utils/AutomationTestId';
import { buildTree } from './workflowTree';

const MAX_NAME_LENGTH = 500;

// What can be added or edited here (the server's HandEditableStepTypes).
export const EDITABLE_STEP_TYPES = [
  'Yes/No Selection',
  'Check Box',
  'Create Drop Down',
  'Add Input Field',
  'Attach Content',
];
const TYPE_LABELS = {
  'Yes/No Selection': 'Yes/No',
  'Check Box': 'Check box',
  'Create Drop Down': 'Drop-down',
  'Add Input Field': 'Input field',
  'Attach Content': 'Attach content',
};
// Steps whose answers can open follow-up steps.
const BRANCHING_TYPES = ['Yes/No Selection', 'Create Drop Down'];

const stripAi = name => String(name || '').replace(/^\s*AI:\s*/i, '');
const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// The editable copy of one step and, under each answer, the steps it opens.
const toNode = (step, children) => {
  const id = Number(step?.workflow_step_id);
  const fields = {
    name: step?.step_name || '',
    question: step?.step_question || '',
    instructions: step?.step_instructions || '',
    numeric_type: step?.numeric_type || '',
    numeric_unit: step?.numeric_unit || '',
    image_required: !!step?.image_required,
    options: (Array.isArray(step?.options) ? step.options : []).filter(o => o != null && o !== '').map(String),
  };
  const branches = {};
  for (const answer of fields.options) branches[answer] = [];
  for (const [answer, kids] of children.get(id) || new Map()) {
    branches[answer] = kids.map(kid => toNode(kid, children));
  }
  return {
    key: String(id),
    id,
    type: step?.step_type || '',
    locked: !!step?.locked,
    original: fields,
    ...fields,
    branches,
  };
};

let newKeySeq = 0;
const newNode = type => {
  const options = type === 'Yes/No Selection' ? ['Yes', 'No'] : type === 'Create Drop Down' ? [''] : [];
  const branches = {};
  if (type === 'Yes/No Selection') options.forEach(o => (branches[o] = []));
  return {
    key: `new_${++newKeySeq}`,
    id: null,
    type,
    locked: false,
    original: null,
    name: '',
    question: '',
    instructions: '',
    numeric_type: '',
    numeric_unit: '',
    image_required: false,
    options,
    branches,
  };
};

const isEditable = node => !node.locked && EDITABLE_STEP_TYPES.includes(node.type);

// Tree edits, by key. Each returns a new tree.
const mapNodes = (nodes, key, fn) =>
  nodes.map(node => {
    if (node.key === key) return fn(node);
    const branches = {};
    for (const [answer, kids] of Object.entries(node.branches)) branches[answer] = mapNodes(kids, key, fn);
    return { ...node, branches };
  });

const removeNode = (nodes, key) =>
  nodes
    .filter(node => node.key !== key)
    .map(node => {
      const branches = {};
      for (const [answer, kids] of Object.entries(node.branches)) branches[answer] = removeNode(kids, key);
      return { ...node, branches };
    });

const moveNode = (nodes, key, delta) => {
  const i = nodes.findIndex(node => node.key === key);
  if (i >= 0) {
    const j = i + delta;
    if (j < 0 || j >= nodes.length || nodes[j].locked) return nodes;
    const next = [...nodes];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  }
  return nodes.map(node => {
    const branches = {};
    for (const [answer, kids] of Object.entries(node.branches)) branches[answer] = moveNode(kids, key, delta);
    return { ...node, branches };
  });
};

const addNode = (nodes, parentKey, answer, added) =>
  parentKey == null
    ? [...nodes, added]
    : mapNodes(nodes, parentKey, node => ({
        ...node,
        branches: { ...node.branches, [answer]: [...(node.branches[answer] || []), added] },
      }));

// The first rule the edit breaks, as { key, message }, or null.
const validate = (name, nodes) => {
  const text = stripAi(name).trim();
  if (!text) return { key: 'name', message: 'Give the workflow a name.' };
  if (`AI: ${text}`.length > MAX_NAME_LENGTH) return { key: 'name', message: 'The workflow name is too long.' };
  if (nodes.length === 0) return { key: 'top', message: 'A workflow needs at least one step.' };
  const walk = list => {
    for (const node of list) {
      if (isEditable(node)) {
        if (!node.name.trim()) return { key: node.key, message: 'Every step needs a name.' };
        if (node.name.trim().length > MAX_NAME_LENGTH) return { key: node.key, message: 'A step name is too long.' };
        // A new input field, or one whose unit changed, needs a field type and
        // a unit type (an untouched one keeps what it has).
        const unitChanged =
          node.id == null ||
          node.numeric_type !== node.original?.numeric_type ||
          node.numeric_unit !== node.original?.numeric_unit;
        if (node.type === 'Add Input Field' && unitChanged) {
          if (!node.numeric_type) return { key: node.key, message: 'Pick a field type for this input field.' };
          if (!node.numeric_unit) return { key: node.key, message: 'Pick a unit type for this input field.' };
        }
        if (node.type === 'Create Drop Down') {
          if (node.options.length === 0 || node.options.some(o => !o.trim()))
            return { key: node.key, message: 'A drop-down needs at least one option, and no option can be blank.' };
          const seen = new Set();
          for (const o of node.options) {
            const k = o.trim().toLowerCase();
            if (seen.has(k)) return { key: node.key, message: `The option "${o.trim()}" is listed twice.` };
            seen.add(k);
          }
        }
      }
      for (const kids of Object.values(node.branches)) {
        const problem = walk(kids);
        if (problem) return problem;
      }
    }
    return null;
  };
  return walk(nodes);
};

// What the server takes (AiWorkflowNodeDto): a kept step by id with only what
// changed, a new step in full, and every answer that opens steps.
export const toEditTree = nodes =>
  nodes.map(node => {
    const branches = Object.entries(node.branches)
      .filter(([, kids]) => kids.length > 0)
      .map(([answer, kids]) => ({ answer: answer.trim(), steps: toEditTree(kids) }));
    if (node.id == null) {
      return {
        new_step: {
          step_type: node.type,
          step_name: node.name.trim(),
          step_question: node.question.trim() || null,
          step_instructions: node.instructions.trim() || null,
          numeric_type: node.numeric_type || null,
          numeric_unit: node.numeric_unit || null,
          image_required: node.image_required,
          ...(node.type === 'Create Drop Down' ? { options: node.options.map(o => o.trim()) } : {}),
        },
        branches,
      };
    }
    const out = { workflow_step_id: node.id, branches };
    if (!isEditable(node)) return out;
    const o = node.original;
    const edit = {};
    if (node.name.trim() !== o.name.trim()) edit.step_name = node.name.trim();
    // An empty string clears the field on the server.
    if (node.question.trim() !== o.question.trim()) edit.step_question = node.question.trim();
    if (node.instructions.trim() !== o.instructions.trim()) edit.step_instructions = node.instructions.trim();
    if (node.numeric_type !== o.numeric_type || node.numeric_unit !== o.numeric_unit) {
      edit.numeric_type = node.numeric_type;
      edit.numeric_unit = node.numeric_unit;
    }
    if (node.image_required !== o.image_required) edit.image_required = node.image_required;
    if (Object.keys(edit).length > 0) out.edit_step = edit;
    const options = node.options.map(x => x.trim());
    if (node.type === 'Create Drop Down' && !sameList(options, o.options.map(x => x.trim()))) out.options = options;
    return out;
  });

const AiWorkflowEditor = ({ workflow, onCancel, onSave }) => {
  const [name, setName] = React.useState(() => stripAi(workflow?.name));
  const [nodes, setNodes] = React.useState(() => {
    const { top, children } = buildTree(workflow?.steps);
    return top.map(step => toNode(step, children));
  });
  // Where the step-type list is open: `${parentKey}|${answer}`, or 'top'.
  const [addingAt, setAddingAt] = React.useState(null);
  const [problem, setProblem] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  // Settings > Workflows' field types and their units, from the server.
  const fieldTypes = Array.isArray(workflow?.input_field_types) ? workflow.input_field_types : [];
  const unitTypesOf = fieldType => fieldTypes.find(t => t.field_type === fieldType)?.unit_types || [];

  const update = (key, patch) => {
    setProblem(null);
    setNodes(prev => mapNodes(prev, key, node => ({ ...node, ...patch })));
  };

  // A drop-down option renamed: the steps it opens follow it.
  const setOption = (node, index, value) => {
    const old = node.options[index];
    const options = node.options.map((o, i) => (i === index ? value : o));
    const branches = { ...node.branches };
    if (old in branches && !(value in branches)) {
      branches[value] = branches[old];
      delete branches[old];
    }
    update(node.key, { options, branches });
  };
  const removeOption = (node, index) => {
    const answer = node.options[index];
    if ((node.branches[answer] || []).length > 0) {
      setProblem({ key: node.key, message: `Remove the steps under "${answer}" before removing that option.` });
      return;
    }
    const branches = { ...node.branches };
    delete branches[answer];
    update(node.key, { options: node.options.filter((_, i) => i !== index), branches });
  };

  const save = async () => {
    const invalid = validate(name, nodes);
    if (invalid) {
      setProblem(invalid);
      return;
    }
    setProblem(null);
    setSaving(true);
    const result = await onSave({ name: stripAi(name).trim(), steps: toEditTree(nodes) });
    setSaving(false);
    if (!result?.ok) setProblem({ key: 'save', message: result?.error || 'Could not save the workflow.' });
  };

  const renderAdd = (parentKey, answer) => {
    const at = parentKey == null ? 'top' : `${parentKey}|${answer}`;
    const idParent = parentKey ?? 'top';
    if (addingAt !== at) {
      return (
        <Pressable
          testID={ids.workflow_edit_add(idParent, answer)}
          accessible={true}
          accessibilityLabel={ids.workflow_edit_add(idParent, answer)}
          onPress={() => setAddingAt(at)}
          style={styles.addButton}
          disabled={saving}
        >
          <Text style={styles.addText}>+ Add step{answer != null ? ` under “${answer}”` : ''}</Text>
        </Pressable>
      );
    }
    return (
      <View style={styles.typeList}>
        {EDITABLE_STEP_TYPES.map(type => (
          <Pressable
            key={type}
            testID={ids.workflow_edit_add_type(idParent, answer, type)}
            accessible={true}
            accessibilityLabel={ids.workflow_edit_add_type(idParent, answer, type)}
            onPress={() => {
              setNodes(prev => addNode(prev, parentKey, answer, newNode(type)));
              setAddingAt(null);
              setProblem(null);
            }}
            style={styles.chip}
          >
            <Text style={styles.chipText}>{TYPE_LABELS[type]}</Text>
          </Pressable>
        ))}
        <Pressable
          testID={ids.workflow_edit_add_cancel(idParent, answer)}
          accessible={true}
          accessibilityLabel={ids.workflow_edit_add_cancel(idParent, answer)}
          onPress={() => setAddingAt(null)}
          style={styles.chip}
          hitSlop={6}
        >
          <Text style={styles.chipText}>Cancel</Text>
        </Pressable>
      </View>
    );
  };

  const field = (node, key, label, testID, { multiline = false, placeholder } = {}) => (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        testID={testID}
        accessible={true}
        accessibilityLabel={testID}
        value={node[key]}
        onChangeText={value => update(node.key, { [key]: value })}
        placeholder={placeholder}
        placeholderTextColor={Colors.gray3}
        multiline={multiline}
        maxLength={MAX_NAME_LENGTH}
        editable={!saving}
        style={[styles.input, multiline && styles.inputMultiline]}
      />
    </View>
  );

  const renderNode = (node, number, siblings, index) => {
    const editable = isEditable(node);
    const canMove = !node.locked && !saving;
    const answers = BRANCHING_TYPES.includes(node.type) ? node.options.filter(o => o.trim()) : [];
    const flagged = problem?.key === node.key;
    return (
      <View
        key={node.key}
        testID={ids.workflow_edit_step(node.key)}
        accessible={false}
        style={[styles.step, number == null && styles.stepNested, node.locked && styles.stepLocked, flagged && styles.stepFlagged]}
      >
        <View style={styles.stepHead}>
          {number != null ? <Text style={styles.stepIndex}>{number}</Text> : null}
          <Text style={styles.stepType} numberOfLines={1}>
            {TYPE_LABELS[node.type] || node.type || 'Step'}
            {node.id == null ? ' · new' : ''}
          </Text>
          {canMove ? (
            <>
              <Pressable
                testID={ids.workflow_edit_step_up(node.key)}
                accessible={true}
                accessibilityLabel={ids.workflow_edit_step_up(node.key)}
                onPress={() => setNodes(prev => moveNode(prev, node.key, -1))}
                disabled={index === 0}
                hitSlop={6}
                style={styles.iconButton}
              >
                <Text style={[styles.iconText, index === 0 && styles.iconDisabled]}>▲</Text>
              </Pressable>
              <Pressable
                testID={ids.workflow_edit_step_down(node.key)}
                accessible={true}
                accessibilityLabel={ids.workflow_edit_step_down(node.key)}
                onPress={() => setNodes(prev => moveNode(prev, node.key, 1))}
                disabled={index === siblings.length - 1}
                hitSlop={6}
                style={styles.iconButton}
              >
                <Text style={[styles.iconText, index === siblings.length - 1 && styles.iconDisabled]}>▼</Text>
              </Pressable>
              <Pressable
                testID={ids.workflow_edit_step_remove(node.key)}
                accessible={true}
                accessibilityLabel={ids.workflow_edit_step_remove(node.key)}
                onPress={() => {
                  setProblem(null);
                  setNodes(prev => removeNode(prev, node.key));
                }}
                hitSlop={6}
                style={styles.iconButton}
              >
                <CloseXIcon width={18} height={18} />
              </Pressable>
            </>
          ) : null}
        </View>

        {node.locked ? (
          <Text style={styles.note}>Results are recorded on this step, so it is kept as it is.</Text>
        ) : !editable ? (
          <Text style={styles.note}>This kind of step is edited in Settings › Workflows.</Text>
        ) : null}

        {editable ? (
          <>
            {field(node, 'name', 'Name', ids.workflow_edit_step_name(node.key))}
            {field(node, 'question', 'Question', ids.workflow_edit_step_question(node.key), {
              placeholder: 'Optional',
            })}
            {field(node, 'instructions', 'Instructions', ids.workflow_edit_step_instructions(node.key), {
              multiline: true,
              placeholder: 'Optional',
            })}

            {node.type === 'Create Drop Down' ? (
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Options</Text>
                {node.options.map((option, i) => (
                  <View key={`${node.key}-opt-${i}`} style={styles.optionEditRow}>
                    <TextInput
                      testID={ids.workflow_edit_option(node.key, i)}
                      accessible={true}
                      accessibilityLabel={ids.workflow_edit_option(node.key, i)}
                      value={option}
                      onChangeText={value => setOption(node, i, value)}
                      placeholder={`Option ${i + 1}`}
                      placeholderTextColor={Colors.gray3}
                      maxLength={MAX_NAME_LENGTH}
                      editable={!saving}
                      style={[styles.input, styles.optionInput]}
                    />
                    <Pressable
                      testID={ids.workflow_edit_option_remove(node.key, i)}
                      accessible={true}
                      accessibilityLabel={ids.workflow_edit_option_remove(node.key, i)}
                      onPress={() => removeOption(node, i)}
                      hitSlop={6}
                      style={styles.iconButton}
                    >
                      <CloseXIcon width={16} height={16} />
                    </Pressable>
                  </View>
                ))}
                <Pressable
                  testID={ids.workflow_edit_option_add(node.key)}
                  accessible={true}
                  accessibilityLabel={ids.workflow_edit_option_add(node.key)}
                  onPress={() => update(node.key, { options: [...node.options, ''] })}
                  style={styles.addButton}
                >
                  <Text style={styles.addText}>+ Add option</Text>
                </Pressable>
              </View>
            ) : null}

            {node.type === 'Add Input Field' ? (
              <>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Field type</Text>
                  <View style={styles.typeList}>
                    {fieldTypes.map((t, i) => {
                      const on = t.field_type === node.numeric_type;
                      return (
                        <Pressable
                          key={t.field_type}
                          testID={ids.workflow_edit_step_field_type(node.key, i)}
                          accessible={true}
                          accessibilityLabel={ids.workflow_edit_step_field_type(node.key, i)}
                          // A new field type starts without a unit (and the
                          // server drops the old range), as in Settings.
                          onPress={() =>
                            on ||
                            update(node.key, {
                              numeric_type: t.field_type,
                              numeric_unit: t.unit_types.length === 1 ? t.unit_types[0] : '',
                            })
                          }
                          style={[styles.chip, on && styles.chipOn]}
                        >
                          <Text style={[styles.chipText, on && styles.chipTextOn]}>{t.field_type}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
                {unitTypesOf(node.numeric_type).length > 0 ? (
                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>Unit type</Text>
                    <View style={styles.typeList}>
                      {unitTypesOf(node.numeric_type).map((unit, i) => {
                        const on = unit === node.numeric_unit;
                        return (
                          <Pressable
                            key={unit}
                            testID={ids.workflow_edit_step_unit(node.key, i)}
                            accessible={true}
                            accessibilityLabel={ids.workflow_edit_step_unit(node.key, i)}
                            onPress={() => update(node.key, { numeric_unit: unit })}
                            style={[styles.chip, on && styles.chipOn]}
                          >
                            <Text style={[styles.chipText, on && styles.chipTextOn]}>{unit.trim()}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </>
            ) : null}

            <Pressable
              testID={ids.workflow_edit_step_photo(node.key)}
              accessible={true}
              accessibilityLabel={ids.workflow_edit_step_photo(node.key)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: node.image_required }}
              onPress={() => update(node.key, { image_required: !node.image_required })}
              style={styles.checkRow}
            >
              <View style={[styles.checkBox, node.image_required && styles.checkBoxOn]}>
                {node.image_required ? <Text style={styles.checkMark}>✓</Text> : null}
              </View>
              <Text style={styles.checkLabel}>Photo required (also makes the step required)</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.stepName}>{node.name || 'Step'}</Text>
            {node.question && node.question !== node.name ? <Text style={styles.stepBody}>{node.question}</Text> : null}
            {node.instructions ? <Text style={styles.stepInstructions}>{node.instructions}</Text> : null}
          </>
        )}

        {flagged ? <Text style={styles.error}>{problem.message}</Text> : null}

        {answers.map(answer => {
          const kids = node.branches[answer] || [];
          // A locked step's follow-ups are shown, but nothing is added under it.
          if (node.locked && kids.length === 0) return null;
          return (
            <View key={`${node.key}-${answer}`} style={styles.branch}>
              <Text style={styles.branchLabel}>If “{answer}”:</Text>
              {kids.map((kid, i) => renderNode(kid, null, kids, i))}
              {!node.locked && !saving ? renderAdd(node.key, answer) : null}
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable
          testID={ids.workflow_edit_cancel}
          accessible={true}
          accessibilityLabel={ids.workflow_edit_cancel}
          onPress={onCancel}
          disabled={saving}
          hitSlop={10}
        >
          <Text style={styles.headerAction}>Cancel</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
          Edit workflow
        </Text>
        {saving ? (
          <ActivityIndicator size="small" color={Colors.blue7} />
        ) : (
          <Pressable
            testID={ids.workflow_edit_save}
            accessible={true}
            accessibilityLabel={ids.workflow_edit_save}
            onPress={save}
            hitSlop={10}
          >
            <Text style={[styles.headerAction, styles.headerSave]}>Save</Text>
          </Pressable>
        )}
      </View>
      {/* Scrolls the focused field above the keyboard on both platforms, in
          the Modal's own window too, where Android's adjustResize does not. */}
      <KeyboardAwareScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        <Text style={styles.hint}>
          Changes apply to this workflow and to its steps on the work order. Steps with results recorded on them are
          kept as they are.
        </Text>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Workflow name</Text>
          <View style={[styles.nameRow, problem?.key === 'name' && styles.stepFlagged]}>
            <Text style={styles.namePrefix}>AI:</Text>
            <TextInput
              testID={ids.workflow_edit_name}
              accessible={true}
              accessibilityLabel={ids.workflow_edit_name}
              value={name}
              onChangeText={value => {
                setProblem(null);
                setName(value);
              }}
              maxLength={MAX_NAME_LENGTH - 4}
              editable={!saving}
              style={[styles.input, styles.nameInput]}
            />
          </View>
          {problem?.key === 'name' ? <Text style={styles.error}>{problem.message}</Text> : null}
        </View>

        {nodes.map((node, i) => renderNode(node, i + 1, nodes, i))}
        {problem?.key === 'top' ? <Text style={styles.error}>{problem.message}</Text> : null}
        {!saving ? renderAdd(null, undefined) : null}
        {problem?.key === 'save' ? <Text style={[styles.error, styles.saveError]}>{problem.message}</Text> : null}
      </KeyboardAwareScrollView>
    </View>
  );
};

export default AiWorkflowEditor;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.TXTINPT,
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    textAlign: 'center',
    fontSize: theme.fontSize.lg,
    color: Colors.black,
    fontFamily: theme.fontFamily.black,
  },
  headerAction: {
    fontSize: theme.fontSize.md,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  headerSave: {
    fontFamily: theme.fontFamily.bold,
  },
  body: {
    padding: 16,
    paddingBottom: 48,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  hint: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 12,
  },
  field: {
    marginTop: 8,
  },
  fieldLabel: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.medium,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    backgroundColor: Colors.white,
  },
  inputMultiline: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 6,
  },
  namePrefix: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.medium,
  },
  nameInput: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  step: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    backgroundColor: Colors.white,
  },
  stepNested: {
    marginTop: 6,
  },
  stepLocked: {
    backgroundColor: Colors.bgColor,
  },
  stepFlagged: {
    borderColor: Colors.inred,
  },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepIndex: {
    minWidth: 20,
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.black,
  },
  stepType: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.medium,
  },
  iconButton: {
    padding: 4,
    flexShrink: 0,
  },
  iconText: {
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.bold,
  },
  iconDisabled: {
    color: Colors.gray4,
  },
  note: {
    marginTop: 4,
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  stepName: {
    marginTop: 4,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  stepBody: {
    marginTop: 4,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  stepInstructions: {
    marginTop: 4,
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  optionEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  optionInput: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  typeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  chip: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 14,
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: Colors.white,
  },
  chipOn: {
    borderColor: Colors.blue7,
    backgroundColor: Colors.blue7,
  },
  chipText: {
    fontSize: theme.fontSize.xs,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  chipTextOn: {
    color: Colors.white,
  },
  addButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  addText: {
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  // min, not fixed: the tick is a Text glyph and grows with the text size.
  checkBox: {
    minWidth: 20,
    minHeight: 20,
    flexShrink: 0,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.gray4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  checkBoxOn: {
    borderColor: Colors.blue7,
    backgroundColor: Colors.blue7,
  },
  checkMark: {
    fontSize: theme.fontSize.xs,
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
  },
  checkLabel: {
    flexShrink: 1,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
  branch: {
    marginTop: 8,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: Colors.TXTINPT,
  },
  branchLabel: {
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.medium,
  },
  error: {
    marginTop: 6,
    fontSize: theme.fontSize.sm,
    color: Colors.inred,
    fontFamily: theme.fontFamily.regular,
  },
  saveError: {
    marginTop: 12,
  },
});

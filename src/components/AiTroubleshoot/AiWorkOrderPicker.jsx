// What the assistant's + offers away from any record (the work order list):
// which work order to diagnose, narrowed by customer. Picking one hands it to
// onPick, which opens that work order's diagnosis (equipment, photos,
// Diagnose problem) as if the assistant had been opened on it. "Just ask a
// question" keeps the conversation that is about no record.

import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { ai_troubleshoot_test_ids } from '../../utils/AutomationTestId';
import AiRadioOption from './AiRadioOption';
import { listWorkOrdersForAi } from './tools/conversationWorkOrders';
import { useRenamedText } from '../../Hooks/usePageNames';

// Customers shown before "Show all".
const CUSTOMERS_SHOWN = 5;

const formatDate = value => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : '';
};

const AiWorkOrderPicker = ({ onPick, onJustAsk }) => {
  const [workOrders, setWorkOrders] = React.useState(null);
  const [customerId, setCustomerId] = React.useState(null);
  const [allCustomers, setAllCustomers] = React.useState(false);
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();

  React.useEffect(() => {
    let cancelled = false;
    listWorkOrdersForAi().then(rows => {
      if (!cancelled) setWorkOrders(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // The customers that have a work order here, most work orders first.
  const customers = React.useMemo(() => {
    const byId = new Map();
    (workOrders || []).forEach(wo => {
      if (!wo.customerId) return;
      const entry = byId.get(wo.customerId) || { id: wo.customerId, name: wo.customerName, count: 0 };
      entry.count += 1;
      byId.set(wo.customerId, entry);
    });
    return [...byId.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [workOrders]);

  const shownCustomers = allCustomers ? customers : customers.slice(0, CUSTOMERS_SHOWN);
  const filtered = (workOrders || []).filter(wo => !customerId || wo.customerId === customerId);
  const count = n => rt(`${n} work order${n === 1 ? '' : 's'}`);

  if (workOrders === null) return <Text style={styles.lead}>{rt('Loading work orders…')}</Text>;

  return (
    <View>
      <Text style={styles.lead}>
        {rt('Pick the work order to diagnose. Narrow the list by customer if it is long.')}
      </Text>

      {customers.length > 1 ? (
        <View style={styles.group}>
          <Text style={styles.sectionLabel}>{rt('Which customer? (optional)')}</Text>
          <AiRadioOption
            testID={ai_troubleshoot_test_ids.customer_filter_all}
            title={rt('All customers')}
            meta={count(workOrders.length)}
            selected={!customerId}
            onPress={() => setCustomerId(null)}
          />
          {shownCustomers.map(customer => (
            <AiRadioOption
              key={customer.id}
              testID={ai_troubleshoot_test_ids.customer_filter(customer.id)}
              title={customer.name || `${rt('Customer')} ${customer.id}`}
              meta={count(customer.count)}
              selected={customerId === customer.id}
              onPress={() => setCustomerId(customerId === customer.id ? null : customer.id)}
            />
          ))}
          {customers.length > CUSTOMERS_SHOWN ? (
            <Pressable
              testID={ai_troubleshoot_test_ids.customer_filter_more}
              accessible={true}
              accessibilityLabel={ai_troubleshoot_test_ids.customer_filter_more}
              onPress={() => setAllCustomers(v => !v)}
              hitSlop={8}
            >
              <Text style={styles.link}>
                {rt(allCustomers ? 'Show fewer customers' : `Show all ${customers.length} customers`)}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.group}>
        <Text style={styles.sectionLabel}>{rt('Which work order?')}</Text>
        {filtered.length === 0 ? (
          <Text style={styles.hint}>{rt('No work orders on this device.')}</Text>
        ) : (
          filtered.map(wo => (
            <AiRadioOption
              key={wo.workOrderId}
              testID={ai_troubleshoot_test_ids.work_order_pick(wo.workOrderId)}
              title={`${wo.name || rt('Work order')} #${wo.interfaceNumber}`}
              meta={[wo.customerName, wo.status, formatDate(wo.date)].filter(Boolean).join(' · ')}
              onPress={() => onPick?.(wo)}
            />
          ))
        )}
      </View>

      {onJustAsk ? (
        <Pressable
          testID={ai_troubleshoot_test_ids.just_ask}
          accessible={true}
          accessibilityLabel={ai_troubleshoot_test_ids.just_ask}
          onPress={onJustAsk}
          hitSlop={8}
        >
          <Text style={styles.link}>{rt('Or just ask a question, about no work order')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export default AiWorkOrderPicker;

const styles = StyleSheet.create({
  lead: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    marginBottom: 14,
  },
  group: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
    marginBottom: 8,
  },
  hint: {
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  link: {
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
    paddingVertical: 4,
  },
});

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  getAgentDashboardData,
  canViewField,
  getAgentTypeLabel,
  getDashboardFieldsVisibility,
} from '../utils/dashboardUtils';

/**
 * AgentDashboard Component
 * Displays agent-specific information based on agent type
 * @param {number} agentType - 0 for Retailer, 1 for Wholesaler
 * @param {object} agentData - object with salesRate, commission, agentRate
 */
const AgentDashboard = ({ agentType, agentData = {} }) => {
  const fieldsVisibility = getDashboardFieldsVisibility(agentType);
  const agentTypeLabel = getAgentTypeLabel(agentType);

  return (
    <View style={styles.container}>
      {/* Agent Type Header */}
      <View style={styles.headerSection}>
        <Text style={styles.headerText}>Agent Type: {agentTypeLabel}</Text>
      </View>

      {/* Sales Rate - Always Visible */}
      <View style={styles.fieldSection}>
        <Text style={styles.fieldLabel}>Sales Rate</Text>
        <Text style={styles.fieldValue}>
          {agentData.salesRate != null ? agentData.salesRate : 'N/A'}
        </Text>
      </View>

      {/* Commission - Only for Retailers */}
      {fieldsVisibility.commission && (
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Commission</Text>
          <Text style={styles.fieldValue}>
            {agentData.commission != null ? agentData.commission : 'N/A'}
          </Text>
        </View>
      )}

      {/* Agent Rate - Only for Wholesalers */}
      {fieldsVisibility.agentRate && (
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>Agent Rate</Text>
          <Text style={styles.fieldValue}>
            {agentData.agentRate != null ? agentData.agentRate : 'N/A'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 16,
    marginVertical: 12,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  headerSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingBottom: 12,
    marginBottom: 12,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  fieldSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  fieldLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
});

export default AgentDashboard;

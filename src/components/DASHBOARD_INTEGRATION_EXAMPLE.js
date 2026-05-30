/**
 * INTEGRATION EXAMPLE FOR PROFILE SCREEN OR DASHBOARD
 *
 * This file demonstrates how to use the AgentDashboard component
 * and utility functions in your existing screens.
 */

// ============================================
// EXAMPLE 1: Using the AgentDashboard Component
// ============================================

import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import AgentDashboard from '../components/AgentDashboard';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ProfileScreenExample = () => {
  const [agentType, setAgentType] = useState(null);
  const [agentData, setAgentData] = useState({
    salesRate: '15%',
    commission: '5%', // Only for Retailers
    agentRate: '10%', // Only for Wholesalers
  });

  useEffect(() => {
    // Fetch agent type from AsyncStorage or API
    const getAgentType = async () => {
      try {
        const userType = await AsyncStorage.getItem('agentType');
        setAgentType(parseInt(userType) || 0);
      } catch (error) {
        console.error('Error fetching agent type:', error);
      }
    };
    getAgentType();
  }, []);

  if (agentType === null) return null;

  return (
    <ScrollView style={styles.container}>
      {/* Your existing profile content */}

      {/* Add the AgentDashboard component */}
      <AgentDashboard agentType={agentType} agentData={agentData} />
    </ScrollView>
  );
};

// ============================================
// EXAMPLE 2: Using Utility Functions Directly
// ============================================

import {
  getAgentDashboardData,
  canViewField,
  getDashboardFieldsVisibility,
  getAgentTypeLabel,
} from '../utils/dashboardUtils';

const DashboardWithUtilities = () => {
  const agentType = 1; // 1 for Wholesaler, 0 for Retailer

  // Get filtered data based on agent type
  const dashboardData = getAgentDashboardData(agentType, {
    salesRate: '15%',
    commission: '5%',
    agentRate: '10%',
  });

  // Check if specific fields are visible
  const canSeeCommission = canViewField(agentType, 'commission');
  const canSeeAgentRate = canViewField(agentType, 'agentRate');

  // Get visibility status for all fields
  const fieldsVisibility = getDashboardFieldsVisibility(agentType);

  // Get human-readable agent type
  const typeLabel = getAgentTypeLabel(agentType);

  return (
    <View style={styles.container}>
      {/* Example: Conditional rendering using utilities */}
      {canSeeCommission && (
        <View style={styles.fieldRow}>
          <Text>Commission: 5%</Text>
        </View>
      )}

      {canSeeAgentRate && (
        <View style={styles.fieldRow}>
          <Text>Agent Rate: 10%</Text>
        </View>
      )}

      {/* Example: Using fieldsVisibility object */}
      <View style={styles.fieldRow}>
        <Text
          style={fieldsVisibility.commission ? styles.visible : styles.hidden}
        >
          Commission Info
        </Text>
      </View>
    </View>
  );
};

// ============================================
// EXAMPLE 3: Advanced Conditional Rendering
// ============================================

const AdvancedDashboard = ({ agentType, agentData }) => {
  const fieldsVisibility = getDashboardFieldsVisibility(agentType);

  // Define all available fields with their properties
  const dashboardFields = [
    {
      key: 'salesRate',
      label: 'Sales Rate',
      value: agentData.salesRate,
    },
    {
      key: 'commission',
      label: 'Commission',
      value: agentData.commission,
    },
    {
      key: 'agentRate',
      label: 'Agent Rate',
      value: agentData.agentRate,
    },
  ];

  return (
    <View>
      {dashboardFields
        .filter(field => fieldsVisibility[field.key])
        .map(field => (
          <View key={field.key} style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{field.label}</Text>
            <Text style={styles.fieldValue}>
              {field.value != null ? field.value : 'N/A'}
            </Text>
          </View>
        ))}
    </View>
  );
};

// ============================================
// SECURITY VERIFICATION FUNCTION
// ============================================

/**
 * Verify that restricted data is not exposed to the wrong agent type
 * Use this during development to ensure security compliance
 */
export const verifyAgentDataSecurity = (agentType, dataToDisplay) => {
  const violations = [];

  if (agentType === 0) {
    // Retailer should NOT see 'agentRate'
    if (dataToDisplay.agentRate !== undefined) {
      violations.push('⚠️ SECURITY VIOLATION: Retailer can see agentRate');
    }
  }

  if (agentType === 1) {
    // Wholesaler should NOT see 'commission'
    if (dataToDisplay.commission !== undefined) {
      violations.push('⚠️ SECURITY VIOLATION: Wholesaler can see commission');
    }
  }

  if (violations.length > 0) {
    console.warn('Security Violations Detected:', violations);
    return false;
  }

  console.log('✅ Data security verified for agent type:', agentType);
  return true;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  fieldLabel: {
    fontSize: 14,
    color: '#666',
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  visible: {
    opacity: 1,
  },
  hidden: {
    display: 'none',
  },
});

export default {
  ProfileScreenExample,
  DashboardWithUtilities,
  AdvancedDashboard,
  verifyAgentDataSecurity,
};

/**
 * Dashboard Utility Functions
 * Handles conditional rendering based on Agent Type
 * Type 0: Retailer | Type 1: Wholesaler
 */

/**
 * Returns dashboard data based on agent type
 * @param {number} agentType - 0 for Retailer, 1 for Wholesaler
 * @param {object} data - object containing salesRate, commission, and agentRate
 * @returns {object} - filtered data based on agent type
 */
export const getAgentDashboardData = (agentType, data = {}) => {
  const baseData = {
    salesRate: data.salesRate != null ? data.salesRate : null,
  };

  if (agentType === 1) {
    // Wholesaler - show Sales Rate and Agent Rate only
    return {
      ...baseData,
      agentRate: data.agentRate != null ? data.agentRate : null,
      displayType: 'WHOLESALER',
    };
  } else if (agentType === 0) {
    // Retailer - show Sales Rate and Commission only
    return {
      ...baseData,
      commission: data.commission != null ? data.commission : null,
      displayType: 'RETAILER',
    };
  }

  return baseData;
};

/**
 * Check if user can view a specific field based on agent type
 * @param {number} agentType - 0 for Retailer, 1 for Wholesaler
 * @param {string} fieldName - name of the field to check
 * @returns {boolean} - true if field should be visible
 */
export const canViewField = (agentType, fieldName) => {
  const allowedFields = {
    WHOLESALER: ['salesRate', 'agentRate'],
    RETAILER: ['salesRate', 'commission'],
  };

  const type = agentType === 1 ? 'WHOLESALER' : 'RETAILER';
  return allowedFields[type]?.includes(fieldName) || false;
};

/**
 * Category Code to Department Code Mapping
 * The category codes might directly map to department codes
 */
const CATEGORY_TO_DEPT_MAPPING = {
  // If category code equals dept code in your system
  3: 3, // Dairy
  4: 6, // API code 4 = Bakery (maps to standard code 6)
  6: 6, // Bakery
  8: 8, // Sumangal
  16: 16, // Audhyogik

  // Common bakery category codes - adjust based on your system
  1: 6,
  2: 6,
  5: 6,
  7: 6,
  9: 6,
  11: 6,
  13: 6,
  15: 6,
  21: 6,
  22: 6,
  23: 6,

  // Sumangal category codes
  12: 8,
  14: 8,
  18: 8,
  20: 8,
  24: 8,
  25: 8,

  // Audhyogik category codes
  10: 16,
  17: 16,
  19: 16,
  26: 16,
  27: 16,
};

/**
 * Determine department code - comprehensive scan of all possible fields
 * @param {object} item - cart item with various possible category/dept fields
 * @param {string} categoryCode - explicit category code
 * @param {string} itemName - item name for keyword matching
 * @returns {number} - department code (3, 6, 8, 16, or default 3)
 */
export const getDeptCodeFromItem = (
  item = {},
  categoryCode = null,
  itemName = '',
) => {
  // Check direct dept fields first - with mapping for API codes
  if (item.deptCode) {
    const mappedCode =
      CATEGORY_TO_DEPT_MAPPING[Number(item.deptCode)] || Number(item.deptCode);
    console.log(
      '✅ Using item.deptCode:',
      item.deptCode,
      '→ mapped to:',
      mappedCode,
    );
    return mappedCode;
  }
  if (item.DeptCode) {
    const mappedCode =
      CATEGORY_TO_DEPT_MAPPING[Number(item.DeptCode)] || Number(item.DeptCode);
    console.log(
      '✅ Using item.DeptCode:',
      item.DeptCode,
      '→ mapped to:',
      mappedCode,
    );
    return mappedCode;
  }

  // Check all possible category code fields
  const possibleCatCodes = [
    categoryCode,
    item.CatCode,
    item.ItemCategoryCode,
    item.CategoryCode,
    item.catCode,
    item.category_code,
  ];

  for (let code of possibleCatCodes) {
    if (code) {
      const numCode = Number(code);
      if (CATEGORY_TO_DEPT_MAPPING[numCode]) {
        console.log('✅ Category code match:', {
          code: numCode,
          deptCode: CATEGORY_TO_DEPT_MAPPING[numCode],
        });
        return CATEGORY_TO_DEPT_MAPPING[numCode];
      }
    }
  }

  // Try item name and category name keywords
  const nameToCheck = `${itemName || ''} ${
    item.ItemNameEnglish || ''
  }`.toLowerCase();

  if (
    nameToCheck.includes('bakery') ||
    nameToCheck.includes('bread') ||
    nameToCheck.includes('polypack') ||
    nameToCheck.includes('cake') ||
    nameToCheck.includes('biscuit') ||
    nameToCheck.includes('rusk') ||
    nameToCheck.includes('pastry') ||
    nameToCheck.includes('maida')
  ) {
    console.log('✅ Name-based match (Bakery):', { itemName });
    return 6;
  }

  if (nameToCheck.includes('sumangal')) {
    console.log('✅ Name-based match (Sumangal):', { itemName });
    return 8;
  }

  if (
    nameToCheck.includes('hand made') ||
    nameToCheck.includes('handmade') ||
    nameToCheck.includes('audhyogik') ||
    nameToCheck.includes('craft')
  ) {
    console.log('✅ Name-based match (Audhyogik):', { itemName });
    return 16;
  }

  console.log('⚠️ No mapping found, defaulting to Dairy');
  return 3;
};

/**
 * Legacy function - kept for compatibility
 */
export const getDeptCodeFromCategory = (categoryCode, itemName = '') => {
  return (
    CATEGORY_TO_DEPT_MAPPING[Number(categoryCode)] ||
    getDeptCodeFromItem({}, categoryCode, itemName)
  );
};

/**
 * Get readable agent type label
 * @param {number} agentType - 0 for Retailer, 1 for Wholesaler
 * @returns {string} - human-readable agent type
 */
export const getAgentTypeLabel = agentType => {
  return agentType === 1 ? 'Wholesaler' : 'Retailer';
};

/**
 * Returns visibility configuration for all dashboard fields
 * @param {number} agentType - 0 for Retailer, 1 for Wholesaler
 * @returns {object} - visibility status for each field
 */
export const getDashboardFieldsVisibility = agentType => {
  return {
    salesRate: true, // Always visible for both types
    commission: canViewField(agentType, 'commission'),
    agentRate: canViewField(agentType, 'agentRate'),
  };
};

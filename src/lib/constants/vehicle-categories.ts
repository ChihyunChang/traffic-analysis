/**
 * Vehicle categories constants for auto-categorization
 * Based on Taiwan traffic vehicle classification system
 */

// Basic vehicles - NO category selection field shown
export const BASIC_VEHICLES = ['機車', '小型車', '大型車'] as const;

// Vehicles that require category selection but might not have a specific subcategory
export const VEHICLES_REQUIRING_CATEGORY = ['聯結車'] as const;

// Vehicle categories with their subcategories
export const VEHICLE_CATEGORIES = {
  construction: {
    label: '施工車輛',
    prefix: '施工車輛',
    subcategories: [
      '吊車',
      '預拌混凝土車',
      '灌漿車',
      '工程車',
      '聯結車(砂石車)',
      '聯結車(平板拖車)'
    ]
  },
  special: {
    label: '特種車',
    prefix: '特種車',
    subcategories: [
      '消防車',
      '救護車', 
      '警車',
      '教練車',
      '灑水車',
      '郵車',
      '垃圾車',
      '聯結車(貨櫃車)',
      '聯結車(槽車)'
    ]
  }
} as const;

// All predefined vehicle names for autocomplete/suggestion
export const ALL_VEHICLE_NAMES = [
  ...BASIC_VEHICLES,
  ...Object.values(VEHICLE_CATEGORIES).flatMap(category => 
    category.subcategories.map(sub => `${category.prefix}-${sub}`)
  )
] as const;

// Type definitions
export type BasicVehicle = typeof BASIC_VEHICLES[number];
export type VehicleCategoryKey = keyof typeof VEHICLE_CATEGORIES;
export type VehicleCategory = typeof VEHICLE_CATEGORIES[VehicleCategoryKey];

/**
 * Auto-suggest category based on label name
 * @param labelName - The vehicle label name
 * @returns Category key, null for basic vehicles, or empty string for unknown
 */
export function getAutoSuggestedCategory(labelName: string): VehicleCategoryKey | null | '' {
  // Check if basic vehicle - no category needed
  if (BASIC_VEHICLES.includes(labelName as BasicVehicle)) {
    return null;
  }
  
  // Check prefix-based categorization
  if (labelName.startsWith('特種車-')) {
    return 'special';
  }
  
  if (labelName.startsWith('施工車輛-')) {
    return 'construction';
  }
  
  // Special case: "聯結車" without specific type needs category selection
  if (labelName === '聯結車') {
    return ''; // Show dropdown with no pre-selection
  }
  
  // Check if it matches any known subcategory pattern
  for (const [key, category] of Object.entries(VEHICLE_CATEGORIES)) {
    if (category.subcategories.some(sub => labelName === sub)) {
      return key as VehicleCategoryKey;
    }
  }
  
  return ''; // Show dropdown with no pre-selection
}

/**
 * Check if a vehicle label requires category selection
 * @param labelName - The vehicle label name
 * @returns true if category selection is required
 */
export function requiresCategorySelection(labelName: string): boolean {
  // Basic vehicles don't need category selection
  if (BASIC_VEHICLES.includes(labelName as BasicVehicle)) {
    return false;
  }
  
  // Vehicles in the requiring category list always need selection
  if (VEHICLES_REQUIRING_CATEGORY.includes(labelName as typeof VEHICLES_REQUIRING_CATEGORY[number])) {
    return true;
  }
  
  // All other non-basic vehicles need category selection
  return true;
}

/**
 * Generate label name with appropriate prefix based on category
 * @param baseName - The base vehicle name (without prefix)
 * @param category - The category key
 * @returns Full label name with prefix
 */
export function generateLabelName(baseName: string, category: VehicleCategoryKey | ''): string {
  if (!category) {
    return baseName;
  }
  
  const categoryConfig = VEHICLE_CATEGORIES[category];
  if (!categoryConfig) {
    return baseName;
  }
  
  // Remove existing prefix if present
  let cleanBaseName = baseName;
  Object.values(VEHICLE_CATEGORIES).forEach(cat => {
    if (baseName.startsWith(`${cat.prefix}-`)) {
      cleanBaseName = baseName.substring(`${cat.prefix}-`.length);
    }
  });
  
  return `${categoryConfig.prefix}-${cleanBaseName}`;
}

/**
 * Extract base name from a prefixed label
 * @param labelName - The full label name (possibly with prefix)
 * @returns Base name without prefix
 */
export function extractBaseName(labelName: string): string {
  for (const category of Object.values(VEHICLE_CATEGORIES)) {
    if (labelName.startsWith(`${category.prefix}-`)) {
      return labelName.substring(`${category.prefix}-`.length);
    }
  }
  return labelName;
}

/**
 * Get category options for dropdown
 * @param t - i18n translation function
 * @returns Array of category options for Select component
 */
export function getCategoryOptions(t?: (key: string) => string) {
  if (!t) {
    // Fallback to hardcoded values if no translation function provided
    return [
      { label: '無分類', value: '' },
      ...Object.entries(VEHICLE_CATEGORIES).map(([key, category]) => ({
        label: category.label,
        value: key
      }))
    ];
  }
  
  return [
    { label: t('recipeCreation.noCategory'), value: '' },
    { label: t('recipeCreation.constructionVehicle'), value: 'construction' },
    { label: t('recipeCreation.specialVehicle'), value: 'special' }
  ];
}

/**
 * Validate if a label name matches the expected format for its category
 * @param labelName - The label name to validate
 * @param category - The expected category
 * @returns true if format is valid
 */
export function validateLabelFormat(labelName: string, category: VehicleCategoryKey | '' | null): boolean {
  if (category === null) {
    // Should be a basic vehicle
    return BASIC_VEHICLES.includes(labelName as BasicVehicle);
  }
  
  if (category === '') {
    // No category - should not have special prefixes
    return !Object.values(VEHICLE_CATEGORIES).some(cat => 
      labelName.startsWith(`${cat.prefix}-`)
    );
  }
  
  // Should have the correct prefix
  const categoryConfig = VEHICLE_CATEGORIES[category];
  return categoryConfig && labelName.startsWith(`${categoryConfig.prefix}-`);
}
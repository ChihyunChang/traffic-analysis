# Vehicle Label Auto-Categorization System

## Overview

The vehicle label auto-categorization system automatically suggests and applies categories to vehicle labels when uploading models for traffic statistics tasks. This system reduces manual work and ensures consistent categorization across the application.

## Features

### 1. Basic Vehicle Auto-Recognition
Labels that match basic vehicle types are automatically handled without requiring category selection:
- `機車` (Motorcycle)
- `小型車` (Small Car)  
- `大型車` (Large Vehicle)

**UI Behavior**: No category selection field is shown for these labels.

### 2. Smart Auto-Suggestion
The system automatically suggests categories for other vehicle types based on:
- **Prefix Detection**: Labels starting with `特種車-` or `施工車輛-`
- **Keyword Matching**: Recognizes vehicle type keywords and suggests appropriate categories

### 3. Category Management
Two main vehicle categories with predefined subcategories:

#### Special Vehicles (特種車)
- 消防車 (Fire Truck)
- 救護車 (Ambulance)
- 警車 (Police Car)
- 教練車 (Driving School Car)
- 灑水車 (Water Sprinkler Truck)
- 郵車 (Mail Truck)
- 垃圾車 (Garbage Truck)
- 聯結車(貨櫃車) (Articulated Truck - Container)
- 聯結車(槽車) (Articulated Truck - Tanker)

#### Construction Vehicles (施工車輛)
- 吊車 (Crane)
- 預拌混凝土車 (Ready-Mix Concrete Truck)
- 灌漿車 (Grouting Truck)
- 工程車 (Engineering Vehicle)
- 聯結車(砂石車) (Articulated Truck - Aggregate)
- 聯結車(平板拖車) (Articulated Truck - Flatbed Trailer)

## Implementation

### Core Functions

#### `getAutoSuggestedCategory(labelName: string)`
Returns the suggested category for a label:
- `null`: Basic vehicle (no category needed)
- `'special'`: Special vehicle category
- `'construction'`: Construction vehicle category  
- `''`: Unknown vehicle (user must select category)

#### `requiresCategorySelection(labelName: string)`
Determines if a label needs category selection:
- `false`: Basic vehicles (機車, 小型車, 大型車)
- `true`: All other vehicles

#### `generateLabelName(baseName: string, category: string)`
Generates the full label name with appropriate prefix:
- `generateLabelName('消防車', 'special')` → `'特種車-消防車'`
- `generateLabelName('吊車', 'construction')` → `'施工車輛-吊車'`

### UI Components

#### Label Editor
- **Auto-categorization**: Detects vehicle type and suggests category
- **Conditional UI**: Shows category selector only for non-basic vehicles
- **Real-time Updates**: Updates label name when category changes

#### Model Config Editor  
- **Batch Processing**: Auto-categorizes all labels when task type is set to traffic statistics
- **Smart Suggestions**: Only applies suggestions for uncategorized labels

## Usage Examples

### Example 1: Model Upload with Mixed Labels
```typescript
// Uploaded model labels
const uploadedLabels = ['機車', '小型車', '消防車', '吊車', '警車'];

// After auto-categorization
const result = [
  { name: '機車', category: null, requiresSelection: false },
  { name: '小型車', category: null, requiresSelection: false },
  { name: '特種車-消防車', category: 'special', requiresSelection: true },
  { name: '施工車輛-吊車', category: 'construction', requiresSelection: true },
  { name: '特種車-警車', category: 'special', requiresSelection: true }
];
```

### Example 2: Category Change
```typescript
// User changes category from special to construction
const originalName = '特種車-消防車';
const newCategory = 'construction';
const newName = generateLabelName(originalName, newCategory);
// Result: '施工車輛-消防車'
```

## Benefits

1. **Reduced Manual Work**: Basic vehicles automatically handled
2. **Smart Suggestions**: Intelligent category detection reduces user input
3. **Consistent Naming**: Standardized prefix format ensures data consistency
4. **Flexible Override**: Users can modify suggested categories
5. **Scalable**: Easy to add new vehicle types and categories

## Configuration

### Adding New Vehicle Types
To add new vehicle subcategories, update the `VEHICLE_CATEGORIES` constant in:
```
src/lib/constants/vehicle-categories.ts
```

### Translation Support
Category names and labels are fully internationalized. Update translations in:
```
public/locales/en/models.json
public/locales/zh-TW/models.json
```

## Technical Details

### File Structure
```
src/lib/constants/
├── vehicle-categories.ts     # Core categorization logic
└── task-types.ts            # Task type constants

src/components/model-config-editor/
├── model-config-editor.tsx  # Auto-categorization on upload
└── label-editor.tsx         # Category selection UI
```

### Dependencies
- No external dependencies
- Uses TypeScript for type safety
- Integrates with Mantine UI components
- Supports i18next for internationalization

### Performance
- All operations are synchronous and lightweight
- Category detection uses simple string matching
- No network requests required for auto-categorization
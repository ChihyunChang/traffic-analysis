# Dynamic Table Height Hook

A comprehensive React hook that calculates optimal table heights by filling available viewport space, eliminating fixed heights and whitespace issues.

## 🎯 Problem Solved

**Before**: Fixed table heights (700px) causing:

- Excessive whitespace on large screens
- Scroll issues on small screens
- Inconsistent user experience
- Wasted screen real estate

**After**: Dynamic calculation that:

- Fills available space perfectly
- Adapts to different screen sizes
- Accounts for all layout components
- Provides consistent UX across devices

## 🚀 Features

- **Smart Calculation**: Accounts for headers, padding, search bars, pagination
- **Responsive**: Adapts to viewport changes and mobile screens
- **Debounced**: Optimized resize handling to prevent performance issues
- **Flexible**: Multiple convenience hooks for different use cases
- **Precise**: Optional container-based calculations for accuracy
- **Robust**: Min/max height constraints and fallback values

## 📊 Layout Analysis

Based on comprehensive research of the application structure:

```
Available Height Calculation:
├── Viewport Height (100vh)
├── - App Shell Header (70px)
├── - Page Layout Header (~80px)
├── - Page Padding (64px total)
├── - Search Bar (60px if enabled)
├── - Pagination (60px if enabled)
├── - Additional Offset (custom)
└── = Dynamic Table Height
```

## 🔧 Hook Variants

### 1. **Main Hook: `useDynamicTableHeight`**

Full control with all configuration options.

```typescript
const { tableHeight, isReady, recalculate } = useDynamicTableHeight({
  hasSearch: true,
  hasPagination: true,
  additionalOffset: 20,
  minHeight: 300,
  maxHeight: 1000,
  containerSelector: '.custom-container',
  debounceDelay: 150,
});
```

### 2. **Page Tables: `usePageTableHeight`**

Optimized for main table pages (models, users, recipes, tasks, licenses).

```typescript
const { tableHeight } = usePageTableHeight();
// Includes: search + pagination + standard offsets
```

### 3. **Simple Tables: `useSimpleTableHeight`**

For basic tables without search/pagination.

```typescript
const { tableHeight } = useSimpleTableHeight(200); // minHeight
// No search, no pagination
```

### 4. **Modal Tables: `useModalTableHeight`**

For tables inside modals with constrained height.

```typescript
const { tableHeight } = useModalTableHeight(400); // maxHeight
// Faster response, constrained height
```

## 📖 Usage Examples

### **Standard Page Table Implementation**

```typescript
// pages/models-page/models-page.tsx
import { usePageTableHeight } from '@/lib/hooks';

export function ModelsPagePaginated() {
  const { tableHeight } = usePageTableHeight();

  return (
    <PageLayout title="Models">
      <ModelsTable
        models={models}
        height={tableHeight}
        // ... other props
      />
    </PageLayout>
  );
}
```

### **Table Component with Dynamic Height**

```typescript
// components/models-table.tsx
interface ModelTableProps {
  models: Model[];
  height?: number; // Add height prop
}

export function ModelsTable({ models, height = 700 }: ModelTableProps) {
  return (
    <DataTable
      data={models}
      height={height} // Use dynamic height
      // ... other props
    />
  );
}
```

### **Custom Container Calculation**

```typescript
// For precise measurements
const { tableHeight } = useDynamicTableHeight({
  containerSelector: '.table-container',
  hasSearch: true,
  hasPagination: true,
});

return (
  <div className="table-container">
    <DataTable height={tableHeight} />
  </div>
);
```

### **Modal Table with Constraints**

```typescript
// Inside a modal
const { tableHeight } = useModalTableHeight(500); // max 500px

return (
  <Modal>
    <DataTable height={tableHeight} />
  </Modal>
);
```

## ⚙️ Configuration Options

| Option              | Type    | Default    | Description                          |
| ------------------- | ------- | ---------- | ------------------------------------ |
| `hasSearch`         | boolean | `true`     | Include search bar height (60px)     |
| `hasPagination`     | boolean | `true`     | Include pagination height (60px)     |
| `additionalOffset`  | number  | `0`        | Extra height to subtract             |
| `minHeight`         | number  | `300`      | Minimum table height                 |
| `maxHeight`         | number  | `Infinity` | Maximum table height                 |
| `containerSelector` | string  | -          | CSS selector for precise calculation |
| `debounceDelay`     | number  | `150`      | Resize debounce delay (ms)           |

## 📏 Return Values

| Property          | Type     | Description                     |
| ----------------- | -------- | ------------------------------- |
| `tableHeight`     | number   | Calculated table height         |
| `containerHeight` | number   | Available container height      |
| `viewportHeight`  | number   | Current viewport height         |
| `isReady`         | boolean  | Whether calculation is complete |
| `recalculate`     | function | Manual recalculation trigger    |

## 🎨 Integration Guide

### **Step 1: Update Table Component**

Add optional height prop with fallback:

```typescript
interface TableProps {
  height?: number;
}

function MyTable({ height = 700 }: TableProps) {
  return <DataTable height={height} />;
}
```

### **Step 2: Use Hook in Page**

Import and use appropriate hook variant:

```typescript
import { usePageTableHeight } from '@/lib/hooks';

const { tableHeight } = usePageTableHeight();
```

### **Step 3: Pass Height to Table**

Connect hook result to table component:

```typescript
<MyTable height={tableHeight} />
```

## 🌐 Pages to Update

Apply to all main table pages:

- ✅ **Models Page** (implemented)
- ⏳ **Users Page**
- ⏳ **Recipes Page**
- ⏳ **Tasks Page**
- ⏳ **Licenses Page**

## 📱 Responsive Behavior

- **Desktop (>1024px)**: Full calculation with all offsets
- **Tablet (768-1024px)**: Reduced header estimates
- **Mobile (<768px)**: Optimized for smaller screens

## ⚡ Performance Features

- **Debounced Resize**: Prevents excessive calculations
- **ResizeObserver**: Efficient container monitoring
- **Memoized Calculations**: Optimized re-renders
- **Event Cleanup**: Proper memory management

## 🔄 Advanced Features

### **Navbar Toggle Support**

Automatically recalculates when navbar expands/collapses:

```typescript
// Hook listens for 'navbar-toggle' events
window.dispatchEvent(new Event('navbar-toggle'));
```

### **Manual Recalculation**

Force recalculation for dynamic content:

```typescript
const { recalculate } = useDynamicTableHeight();

// After dynamic content loads
useEffect(() => {
  recalculate();
}, [dynamicContent]);
```

### **Container-Based Precision**

Use specific containers for accurate measurements:

```typescript
const { tableHeight } = useDynamicTableHeight({
  containerSelector: '.table-wrapper',
});
```

This hook provides a comprehensive solution for dynamic table heights that eliminates whitespace issues and creates a consistent, responsive user experience across all table pages.

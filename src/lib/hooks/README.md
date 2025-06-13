# Responsive Modal Hook

A custom React hook that provides responsive modal sizing and styling for consistent modal behavior across different screen sizes.

## Features

- **Responsive sizing**: Automatically adjusts modal size based on viewport width
- **Viewport-aware height**: Calculates optimal modal height with configurable padding
- **Consistent styling**: Provides standardized modal styles
- **Reusable**: Can be used across all table pages (models, users, licenses, recipes, tasks)

## Usage

```typescript
import { useResponsiveModal } from '@/lib/hooks';

function MyModal({ opened, onClose }) {
  const responsiveModal = useResponsiveModal({
    minHeight: 400,        // Minimum modal height
    maxHeight: 800,        // Maximum modal height  
    viewportPadding: 24,   // Padding from viewport edges
    size: 'xl',           // Base modal size
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      size={responsiveModal.size}
      centered={responsiveModal.centered}
      styles={{
        ...responsiveModal.styles,
        // Add your custom styles here
        content: {
          ...responsiveModal.styles.content,
          backgroundColor: 'your-color',
        },
      }}
    >
      <ScrollArea.Autosize mah={responsiveModal.modalHeight - 120}>
        {/* Your modal content */}
      </ScrollArea.Autosize>
    </Modal>
  );
}
```

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `minHeight` | number | 400 | Minimum modal height in pixels |
| `maxHeight` | number | 800 | Maximum modal height in pixels |
| `viewportPadding` | number | 32 | Padding from viewport edges in pixels |
| `size` | string | 'xl' | Base Mantine modal size |

## Return Values

| Property | Type | Description |
|----------|------|-------------|
| `size` | string | Responsive modal size for Mantine Modal |
| `centered` | boolean | Whether modal should be centered |
| `styles` | object | Modal styles object for Mantine Modal |
| `viewportHeight` | number | Current viewport height |
| `modalHeight` | number | Calculated modal height |

## Responsive Behavior

- **Mobile (< 768px)**: Uses 'xs' size
- **Tablet (768px - 1024px)**: Uses 'lg' size  
- **Desktop (> 1024px)**: Uses configured size

## Examples for Different Pages

### Models Page
```typescript
// For model upload/edit dialogs
const responsiveModal = useResponsiveModal({
  minHeight: 500,
  maxHeight: 900,
  size: 'xl',
});
```

### Users Page
```typescript
// For user create/edit dialogs
const responsiveModal = useResponsiveModal({
  minHeight: 400,
  maxHeight: 600,
  size: 'md',
});
```

### Tasks Page
```typescript
// For task creation dialogs
const responsiveModal = useResponsiveModal({
  minHeight: 600,
  maxHeight: 800,
  size: 'lg',
});
```

### Recipes Page
```typescript
// For recipe creation dialogs
const responsiveModal = useResponsiveModal({
  minHeight: 700,
  maxHeight: 900,
  size: 'xl',
});
```

### License Page
```typescript
// For license upload dialogs
const responsiveModal = useResponsiveModal({
  minHeight: 300,
  maxHeight: 500,
  size: 'sm',
});
```

## Integration Steps

1. **Import the hook**:
   ```typescript
   import { useResponsiveModal } from '@/lib/hooks';
   ```

2. **Use in your component**:
   ```typescript
   const responsiveModal = useResponsiveModal(config);
   ```

3. **Apply to Modal component**:
   ```typescript
   <Modal
     size={responsiveModal.size}
     centered={responsiveModal.centered}
     styles={{
       ...responsiveModal.styles,
       // Your custom styles
     }}
   />
   ```

4. **Update ScrollArea height** (if applicable):
   ```typescript
   <ScrollArea.Autosize mah={responsiveModal.modalHeight - 120}>
   ```

This hook ensures consistent modal behavior across all table pages while adapting to different screen sizes and viewport constraints.
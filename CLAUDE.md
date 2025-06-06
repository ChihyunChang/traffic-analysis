# Claude Code Guidelines

This document contains important guidelines and patterns for maintaining the codebase.

## Confirmation Dialogs

**Important**: We use a custom `ConfirmationDialog` component instead of `modals.openConfirmModal`. This ensures consistent styling and behavior across the application.

### Usage Pattern

```tsx
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useState } from "react";

// In your component:
const [showDeleteModal, setShowDeleteModal] = useState(false);

// Show dialog
const handleDelete = () => {
  setShowDeleteModal(true);
};

// Handle confirmation
const confirmDelete = () => {
  // Perform delete action
  performDeleteAction();
  setShowDeleteModal(false);
};

// In JSX:
<ConfirmationDialog
  opened={showDeleteModal}
  onClose={() => setShowDeleteModal(false)}
  onConfirm={confirmDelete}
  title="Delete Item"
  message="Are you sure you want to delete this item?"
  confirmText="Delete"
  cancelText="Cancel"
  confirmColor="red" // red | blue | green | orange
  loading={isDeleting}
/>
```

### Key Features

1. **Consistent Button Layout**: All confirmation dialogs use `Group justify="space-between"` for button alignment
2. **Centered Titles**: Modal titles are always centered
3. **Dark Mode Support**: Properly styled for both light and dark modes
4. **Loading States**: Support for loading state during async operations
5. **Color Options**: Support for different confirmation button colors (red for dangerous actions)

### Migration from modals.openConfirmModal

When you encounter `modals.openConfirmModal`, replace it with the ConfirmationDialog component:

```tsx
// OLD - Don't use this
modals.openConfirmModal({
  title: "Delete Item",
  children: <Text>Are you sure?</Text>,
  labels: { confirm: "Delete", cancel: "Cancel" },
  confirmProps: { color: "red" },
  onConfirm: () => performAction()
});

// NEW - Use this instead
const [showModal, setShowModal] = useState(false);

// Component
<ConfirmationDialog
  opened={showModal}
  onClose={() => setShowModal(false)}
  onConfirm={() => {
    performAction();
    setShowModal(false);
  }}
  title="Delete Item"
  message="Are you sure?"
  confirmText="Delete"
  cancelText="Cancel"
  confirmColor="red"
/>
```

## Linting and Type Checking

Always run linting and type checking after making changes:

```bash
npm run lint
npm run typecheck
```

## Form Styling Guidelines

1. **No Descriptions**: Form dialogs should not include description text
2. **Dividers**: Use dividers below titles in modal forms
3. **Button Groups**: Form buttons should use `Group justify="flex-end"` with proper spacing
4. **Consistent Padding**: Use Box with padding for consistent form width

## Modal Styling

1. **Centered Titles**: All modal titles should be centered
2. **Proper Scrolling**: For large content, use flex layout with ScrollArea
3. **Sticky Headers/Footers**: Headers and footers should remain visible during scroll

## Read-Only Field Styling

When displaying read-only fields in forms, use text display with Paper component instead of disabled input fields:

```tsx
// DON'T use disabled TextInput for read-only fields
<TextInput
  label="Field Name"
  value={value}
  readOnly
  disabled
  styles={{
    input: {
      backgroundColor: surfaceBg,
      cursor: 'not-allowed',
    },
  }}
/>

// DO use Paper with Text for read-only fields
<div>
  <Text size="sm" fw={500} mb={5}>
    {t('form.fieldName')}
  </Text>
  <Paper
    p="sm"
    withBorder
    style={{
      backgroundColor: surfaceBg,
      borderColor: isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[3],
    }}
  >
    <Text size="sm">{value}</Text>
  </Paper>
</div>
```

This provides a cleaner, more consistent appearance for read-only data and better distinguishes between editable and non-editable fields.
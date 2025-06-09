# Claude Code Guidelines

This document contains important guidelines and patterns for maintaining the codebase.

# Traffic Train Analytics Management System

Traffic statistics and object detection system built with modern web technologies.

## Tech Stack

### Core

- **React 19.1.0** + TypeScript 5.8.3 (strict mode)
- **Mantine UI v8.0.1** - Component library
- **Tailwind CSS v4.1.7** - Utility CSS
- **TanStack React Query v5.76.1** - Server state
- **Zustand v4.5.7** - Client state
- **Zod v3.25.7** - Validation
- **React Router DOM v7.6.0** - Routing
- **Vite v6.3.5** - Build tool
- **i18next v25.2.0** - i18n (EN/zh-TW)

### Additional

- **React-Konva v19.0.3** - Canvas regions
- **FFmpeg.wasm** - Video processing
- **Axios v1.9.0** - HTTP client
- **Tabler Icons React v3.33.0** - Icons

## Critical Patterns

### 1. Icon Usage

```typescript
// ✅ ALWAYS use Icons component
import { Icons } from '@/components/icons';
<Icons.Settings size={20} />

// ❌ NEVER import directly
import { IconSettings } from '@tabler/icons-react';
```

To add new icons, edit `/src/components/ui/icon-map.ts`.

### 2. Theme Access

```typescript
// ✅ CORRECT theme access
import { useMantineTheme, useComputedColorScheme } from '@mantine/core';
import { useTheme } from '@/providers/theme-provider';

const mantineTheme = useMantineTheme();
const { theme } = useTheme();
const computedColorScheme = useComputedColorScheme();
const isDark = computedColorScheme === 'dark';

// Mantine properties
const radius = mantineTheme.radius.md;
const spacing = mantineTheme.spacing.md;

// Custom properties
const shadow = theme.other.shadows.md;
const regionColor = theme.other.regionPalette[0];

// Dark mode colors (ALWAYS use optional chaining)
const bgColor = isDark ? theme.colors.dark?.[8] || theme.colors.gray[9] : theme.white;
```

### 3. API Pattern

```typescript
// 1. Zod schema (lib/validator/)
export const taskSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  status: z.enum(['pending', 'running', 'completed', 'failed']),
});

// 2. API service (lib/api/)
export const taskService = {
  getTasks: async (): Promise<Task[]> => {
    const response = await api.get('/api/tasks');
    return taskSchema.array().parse(response.data);
  },
};

// 3. React Query hook (lib/queries/)
export function useTasks() {
  const setTasks = useTaskStore((state) => state.setTasks);
  return useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const data = await taskService.getTasks();
      setTasks(data);
      return data;
    },
  });
}

// 4. Zustand store (lib/store/)
export const useTaskStore = create<TaskState>((set) => ({
  tasks: [],
  setTasks: (tasks) => set({ tasks }),
}));
```

### 4. Multi-Step Forms

For complex workflows, use Zustand for persistence + Mantine Form for validation:

- Page handles navigation guard
- Stepper handles orchestration
- Steps handle specific UI
- Store generates API payloads

### 5. Import Rules

```typescript
// ✅ Use import type for types
import type { Task } from '@/types';
import { taskService } from '@/lib/api';

// Linter auto-fixes import order - don't manually organize
```

## Mantine v8 Compatibility

### Props to Avoid

- ❌ `sx` → ✅ `style`
- ❌ `spacing` → ✅ `gap`
- ❌ `weight` → ✅ `fw`
- ❌ `position` → ✅ `justify`
- ❌ `transform` → ✅ `style={{ textTransform }}`

### Table Columns

```typescript
// ✅ Direct ColumnDef with type assertions
const columns: ColumnDef<DataType>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: (info) => info.getValue() as string,
  },
];
```

## Development Rules

1. **TypeScript**: Run `npm run build` before committing
2. **Colors**: NEVER hardcode - always use theme
3. **Components**: Use Mantine components, don't create custom
4. **State**: React Query for server, Zustand for client
5. **Validation**: Zod schemas for all API responses
6. **i18n**: Use `useTranslation` for all user text
7. **Dark Mode**: Test both themes, use optional chaining for `dark?.[n]`

## Project Structure

```
src/
├── components/     # UI components
├── pages/         # Route pages
├── lib/           # Core utilities
│   ├── api/       # Services
│   ├── queries/   # React Query
│   ├── store/     # Zustand
│   └── validator/ # Zod schemas
└── types/         # TypeScript types
```

## Key Commands

- `npm run dev` - Development
- `npm run build` - Build (run before commit)
- `npm run lint` - Linting

## Anti-Patterns to Avoid

- Don't hardcode colors
- Don't create custom UI components
- Don't manage server state in Zustand
- Don't use `any` types
- Don't forget loading/error states
- Don't access undefined theme properties

## Error Handling System

### Usage

```typescript
// Queries/mutations automatically show error notifications
const mutation = useMutation({
  mutationFn: taskService.createTask,
  onSuccess: () => {
    const { handleSuccess } = useErrorHandler();
    handleSuccess('Task created successfully');
  }
});

// Form validation with field errors
const { getFieldError } = useErrorHandler();
<TextInput error={getFieldError(mutation.error, 'name')} />

// Custom error handling
const { handleError, createError } = useErrorHandler();
if (condition) {
  throw createError('TASK_ALREADY_RUNNING');
}
```

### Error Categories

- **API**: Network, timeout, auth, validation, server errors
- **Validation**: Required fields, format, length, type errors
- **Business**: Task conflicts, permissions, license errors
- **File**: Size, type, upload errors
- **WebSocket**: Connection errors

All errors are automatically translated and shown as notifications.

## FFmpeg.wasm Usage

Client-side video processing for traffic analysis:

- Frame extraction
- Format conversion
- Video optimization

See implementation examples in `components/video-player/`.

## Translation Management

### File Structure

Translation files are located in `public/locales/` with support for English (en) and Traditional Chinese (zh-TW).

```
public/locales/
├── en/
│   ├── auth.json      # Authentication
│   ├── common.json    # Common/shared
│   ├── components.json # Component labels
│   ├── licenses.json  # License management
│   ├── models.json    # Model management
│   ├── recipes.json   # Recipe management
│   ├── tasks.json     # Task management
│   └── users.json     # User management
└── zh-TW/
    └── (same structure)
```

### Translation File Organization

Each translation file follows a consistent structure:

1. **Section Comments**: Use comment keys to organize sections
2. **Alphabetical Order**: Keys within sections are alphabetically sorted
3. **Logical Grouping**: Related keys are grouped together
4. **Consistent Nesting**: Maintain consistent depth and patterns

Example structure:

```json
{
  "// ========== ACTIONS ==========": "",
  "actions": {
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "save": "Save"
  },

  "// ========== FORM ==========": "",
  "form": {
    "email": "Email",
    "emailPlaceholder": "Enter email address",
    "password": "Password",
    "passwordPlaceholder": "Enter password"
  },

  "// ========== NOTIFICATIONS ==========": "",
  "notifications": {
    "deleteError": "Failed to delete",
    "deleteSuccess": "Deleted successfully",
    "saveError": "Failed to save",
    "saveSuccess": "Saved successfully"
  }
}
```

### Translation Key Naming Conventions

1. **Hierarchy**: Use dot notation for logical hierarchy

   - ✅ `form.email`, `form.password`
   - ❌ `formEmail`, `formPassword`

2. **Actions**: Group action-related keys

   - ✅ `actions.delete`, `actions.save`
   - ❌ `deleteButton`, `saveButton`

3. **Messages**: Group by message type

   - ✅ `notifications.deleteSuccess`, `notifications.deleteError`
   - ❌ `deleteSuccessMessage`, `deleteErrorMessage`

4. **Placeholders**: Use descriptive suffixes

   - ✅ `emailPlaceholder`, `passwordPlaceholder`
   - ❌ `emailHint`, `passwordText`

5. **Titles and Descriptions**: Be explicit
   - ✅ `title`, `description`, `message`
   - ❌ `header`, `text`, `content`

### Adding New Translations

1. **Add to English first**: Always start with the English file
2. **Update all languages**: Immediately update corresponding keys in zh-TW
3. **Maintain structure**: Place new keys in appropriate sections
4. **Keep alphabetical order**: Insert keys alphabetically within sections

Example workflow:

```typescript
// 1. Add to English file (en/recipes.json)
"status": {
  "active": "Active",
  "draft": "Draft",    // New key
  "inactive": "Inactive"
}

// 2. Add to Chinese file (zh-TW/recipes.json)
"status": {
  "active": "啟用中",
  "draft": "草稿",      // New translation
  "inactive": "停用"
}

// 3. Use in component
const { t } = useTranslation('recipes');
<Badge>{t(`status.${recipe.status}`)}</Badge>
```

### Keeping Files in Sync

1. **Regular audits**: Check for missing keys between languages
2. **Use TypeScript**: Define translation key types for compile-time safety
3. **Automated checks**: Consider i18next-parser for key extraction
4. **Review process**: Always update both languages in same PR

### Common Translation Patterns

1. **Status values**:

   ```json
   "status": {
     "active": "Active",
     "inactive": "Inactive",
     "pending": "Pending"
   }
   ```

2. **Form fields**:

   ```json
   "form": {
     "fieldName": "Field Label",
     "fieldNamePlaceholder": "Enter value...",
     "fieldNameDescription": "Help text for field"
   }
   ```

3. **Confirmations**:

   ```json
   "confirm": {
     "delete": {
       "title": "Delete Item",
       "message": "Are you sure you want to delete {{name}}?",
       "confirm": "Delete",
       "cancel": "Cancel"
     }
   }
   ```

4. **Notifications**:
   ```json
   "notifications": {
     "actionSuccess": "Action Completed",
     "actionSuccessMessage": "The action was completed successfully",
     "actionError": "Action Failed",
     "actionErrorMessage": "Failed to complete the action"
   }
   ```

### Best Practices

1. **Avoid hardcoding**: Never hardcode user-facing text
2. **Use namespaces**: Organize translations by feature/page
3. **Interpolation**: Use `{{variable}}` for dynamic values
4. **Pluralization**: Use i18next's plural forms when needed
5. **Context**: Provide context for translators with clear key names
6. **Consistency**: Use consistent terminology across all translations
7. **Comments**: Section comments help maintain organization

### Common Mistakes to Avoid

1. ❌ Missing translations in one language
2. ❌ Inconsistent key naming between files
3. ❌ Hardcoded text in components
4. ❌ Overly generic key names (e.g., "message", "text")
5. ❌ Deep nesting (keep to 2-3 levels max)
6. ❌ Duplicate keys in different sections
7. ❌ Breaking alphabetical order within sections

## UI Components Standards

### Search Bar Pattern

Use this consistent search bar pattern throughout the application.

**Features:**

- Search icon on the left of input
- Clear button (X) appears when text is entered
- Search button on the right (blue filled)
- Enter key triggers search
- Clear button resets both input and filter
- Disabled search button when input is empty
- Highlight search results

# Getting Started

## Prerequisites

- Node.js 20+
- Docker (optional, for containerized development)

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd traffic-train-analytics-ui

# Install dependencies
npm install

# Copy environment variables
cp .env.development.example .env.development
# Edit .env.development with your API URLs
```

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Run linting
npm run lint

# Type checking
npm run typecheck
```

## Docker Development

### Using Docker Compose

```bash
# Start development container
docker compose -f docker-compose.dev.yml up -d

# View logs
docker compose -f docker-compose.dev.yml logs -f

# Stop container
docker compose -f docker-compose.dev.yml down

# Clean restart (removes volumes)
docker compose -f docker-compose.dev.yml down -v
docker compose -f docker-compose.dev.yml up -d
```

### Access Points

- Development Server: http://localhost:3000
- API Configuration: Update `.env.development`

### Troubleshooting

If you encounter module errors in Docker:

1. Stop containers: `docker compose -f docker-compose.dev.yml down -v`
2. Remove node_modules volume
3. Restart with clean install

## Environment Variables

Create `.env.development` from the example:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_BASE_URL=ws://localhost:8000
```

## Project Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run typecheck` - Run TypeScript compiler check

## Deployment

The application can be deployed using:

1. **Static hosting** - Build and serve the `dist` folder
2. **Docker** - Use the provided Docker configuration
3. **Node.js server** - Serve the built files with a Node.js server

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Confirmation Dialogs

**Important**: We use a custom `ConfirmationDialog` component instead of `modals.openConfirmModal`. This ensures consistent styling and behavior across the application.

### Usage Pattern

```tsx
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { useState } from 'react';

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
/>;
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
  title: 'Delete Item',
  children: <Text>Are you sure?</Text>,
  labels: { confirm: 'Delete', cancel: 'Cancel' },
  confirmProps: { color: 'red' },
  onConfirm: () => performAction(),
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
/>;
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

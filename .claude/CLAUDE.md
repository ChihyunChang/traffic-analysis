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

Use this consistent search bar pattern throughout the application:

```typescript
// State management
const [searchInput, setSearchInput] = useState("");
const [globalFilter, setGlobalFilter] = useState("");

// Search bar component
<Group gap="xs">
  <TextInput
    placeholder={t("common:action.search")}
    value={searchInput}
    onChange={(e) => setSearchInput(e.target.value)}
    onKeyPress={(e) => {
      if (e.key === 'Enter') {
        setGlobalFilter(searchInput);
      }
    }}
    leftSection={<Icons.Search size={16} />}
    rightSection={
      searchInput && (
        <ActionIcon
          size="sm"
          variant="subtle"
          onClick={() => {
            setSearchInput("");
            setGlobalFilter("");
          }}
          style={{ cursor: "pointer" }}
        >
          <Icons.X size={14} />
        </ActionIcon>
      )
    }
    style={{ width: 300 }}
    size="sm"
  />
  <ActionIcon
    size="lg"
    variant="filled"
    color="blue"
    onClick={() => setGlobalFilter(searchInput)}
    disabled={!searchInput}
  >
    <Icons.Search size={18} />
  </ActionIcon>
</Group>
```

**Features:**

- Search icon on the left of input
- Clear button (X) appears when text is entered
- Search button on the right (blue filled)
- Enter key triggers search
- Clear button resets both input and filter
- Disabled search button when input is empty

**For highlighting search results:**

```typescript
import { highlightSearchTerm } from '@/lib/utils';

// In render:
{
  globalFilter ? highlightSearchTerm(text, globalFilter) : text;
}
```

### Search Bar Pattern

When implementing search bars in tables or lists, use this consistent pattern:

```typescript
// State management
const [searchInput, setSearchInput] = useState("");
const [searchQuery, setSearchQuery] = useState("");

// Handlers
const handleSearch = () => {
  setSearchQuery(searchInput);
  setCurrentPage(1); // Reset pagination
};

const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter') {
    handleSearch();
  }
};

const handleClearSearch = () => {
  setSearchInput("");
  setSearchQuery("");
  setCurrentPage(1);
};

// UI Component
<Group gap="xs">
  <TextInput
    placeholder="Search..."
    value={searchInput}
    onChange={(e) => setSearchInput(e.target.value)}
    onKeyPress={handleKeyPress}
    leftSection={<Icons.Search size={16} />}
    rightSection={
      searchInput && (
        <ActionIcon
          size="sm"
          variant="subtle"
          onClick={handleClearSearch}
          style={{ cursor: "pointer" }}
        >
          <Icons.X size={14} />
        </ActionIcon>
      )
    }
    style={{ width: 240 }}
    size="sm"
    styles={{
      input: {
        '&:focus': {
          borderColor: theme.colors.blue?.[6] || theme.colors.blue[5],
        },
        backgroundColor: isDark
          ? theme.colors.dark?.[7] || theme.colors.gray[8]
          : theme.white,
        border: `1px solid ${isDark ? theme.colors.dark?.[4] || theme.colors.gray[6] : theme.colors.gray[3]}`,
        paddingRight: searchInput ? "36px" : undefined,
      },
    }}
  />
  <Tooltip label="Search" withArrow>
    <ActionIcon
      size="lg"
      variant="filled"
      color="blue"
      onClick={handleSearch}
      disabled={!searchInput}
    >
      <Icons.Search size={18} />
    </ActionIcon>
  </Tooltip>
</Group>

// Filter data based on searchQuery
const filteredData = useMemo(() => {
  if (!searchQuery) return data;
  return data.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
}, [data, searchQuery]);

// Highlight search results
{searchQuery ? highlightSearchTerm(item.name, searchQuery, { theme, isDark }) : item.name}
```

## Important Reminders

- Do only what's asked
- Edit existing files vs creating new
- Never create docs unless requested
- Always validate with TypeScript
- Test dark/light themes

# Mock Authentication Guide

This application supports mock authentication for development and testing purposes.

## Enabling Mock Mode

Set the following environment variable in your `.env.development` file:

```bash
VITE_USE_MOCK_API=true
```

## Available Mock Users

When mock mode is enabled, you can login with the following credentials:

### Superuser (Full Access)
- **Email**: admin@winedge.com
- **Password**: admin123
- **Role**: Superuser with admin group
- **Permissions**: All permissions enabled

### Admin (Full Access)
- **Email**: manager@winedge.com
- **Password**: manager123
- **Role**: Admin group
- **Permissions**: All permissions enabled (except superuser status)

### Operator (Limited Access)
- **Email**: operator@winedge.com
- **Password**: operator123
- **Role**: Operator group
- **Permissions**:
  - Can view recipes, models, licenses
  - Can create, update, and delete tasks
  - Cannot modify recipes, models, or licenses
  - Cannot manage users

### Demo Operator
- **Email**: demo@winedge.com
- **Password**: demo123
- **Role**: Operator group (same as above)

## How It Works

1. When `VITE_USE_MOCK_API=true`, the authentication service will use mock data instead of making real API calls
2. Login attempts are validated against the mock credentials
3. The logged-in user's role is stored and used for all subsequent API calls
4. RBAC (Role-Based Access Control) is fully functional with mock users

## Testing Different Roles

To test different permission levels:

1. Logout from the current session
2. Login with different credentials from the list above
3. Observe how the UI adapts based on the user's permissions:
   - Menu items may be hidden
   - Action buttons may be disabled or hidden
   - Create/Edit/Delete operations may be restricted

## Switching to Real API

To use the real backend API:

1. Set `VITE_USE_MOCK_API=false` in your `.env.development` file
2. Ensure your backend server is running
3. Update `VITE_API_BASE_URL` to point to your backend server
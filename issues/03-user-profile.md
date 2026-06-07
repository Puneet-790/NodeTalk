## What to build

Build the user profile module end-to-end. On first login (Supabase Auth post-signup hook or first-request check), create a row in the `users` table with a generated unique username (based on email prefix + random suffix). Build the profile page showing all fields (name, username, email, bio, profile picture, account creation date). Build the edit profile UI (name, username, bio) with inline validation and username availability check. Implement profile picture upload: file picker → validate MIME type + size → upload to Supabase Storage → generate 200x200 thumbnail via Sharp → store both URLs. Expose a `UserProfile` module on the server with `getProfile`, `updateProfile`, `updateProfilePicture`, `isUsernameAvailable`. Write unit + integration tests for profile CRUD and username validation.

UI must be polished and responsive: image crop preview before upload, clean form layout, loading skeletons, mobile-friendly.

## Acceptance criteria

- [ ] Profile row auto-created for new users after email verification
- [ ] Unique username generated automatically on creation
- [ ] User can view their profile with all fields
- [ ] User can edit name, username, bio with validation
- [ ] Username availability check returns correct results (taken / available)
- [ ] User can upload and change profile picture with thumbnail generated
- [ ] File type and size validation enforced on upload
- [ ] Profile module unit + integration tests pass
- [ ] All pages are responsive and polished

## Blocked by

- [01-monorepo-scaffold-supabase-setup](./01-monorepo-scaffold-supabase-setup.md)

## Status
Pending

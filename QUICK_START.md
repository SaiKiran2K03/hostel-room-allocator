# Quick Start Guide - Hostel Room Allocator

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase project
- Git

### 1. Clone & Install
```bash
cd hostel-wing-app
npm install
npm install --save-dev @types/jsonwebtoken
```

### 2. Set Up Supabase Database

Copy all SQL from [DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md) and run in Supabase SQL Editor:
1. Go to Supabase project → SQL Editor
2. Create new query
3. Paste table creation scripts
4. Execute all

### 3. Configure Environment
```bash
cp .env.local.example .env.local  # if exists
# Edit .env.local with your values:
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
JWT_SECRET=your_secret_key
```

### 4. Create Admin User
```bash
# In Supabase SQL Editor, run:
INSERT INTO students (roll_no, name, email) VALUES 
  ('ADMIN001', 'Admin User', 'admin@college.edu');

INSERT INTO users (roll_no, password_hash, is_admin) VALUES 
  ('ADMIN001', '$2a$10$abc...', true);
```

### 5. Start Development Server
```bash
npm run dev
```

Server runs on `http://localhost:3000`

---

## 📖 Testing the System

### Test Flow (Step by Step)

#### Step 1: Student Login
1. Go to `http://localhost:3000/login`
2. Roll No: `TEST001`
3. Password: `123456`
4. Click Login → Should redirect to Dashboard

#### Step 2: Set Floor Preference
1. From Dashboard, click "Floor Preferences"
2. Select Basement or Upper (try Basement first)
3. Click "Submit Preference"
4. Should see confirmation

#### Step 3: Create Wing
1. Dashboard → Wing Management (tab: "My Wings")
2. Click "Create Wing"
3. Enter wing name: "Basement Squad"
4. Click "Create Wing"
5. Should see invite token generated
6. Copy the token

#### Step 4: Test with Second Student
1. Open new private/incognito window
2. Go to `/login`
3. Roll No: `TEST002`
4. Password: `123456`
5. Login → Should see dashboard
6. Set preference to **Basement** (same as first student)
7. Go to Wing Management → "Join Wing" tab
8. Paste the token from Step 3
9. Click "Join Wing"
10. Should successfully join

#### Step 5: Test Admin Panel
1. Private window with `ADMIN001` / `123456`
2. Navigate to `/admin`
3. Should see:
   - Lock status (green if unlocked)
   - Statistics
   - Lock/Unlock button
4. Click Lock button
5. Try creating new wing in another window → Should get "Submissions locked" error

#### Step 6: Export Data
1. In admin dashboard, go to "Export Data" tab
2. Click "Export as JSON" or "Export as CSV"
3. Check file contains all data

---

## 🔍 Testing Checklist

### Authentication
- [ ] Login with valid credentials
- [ ] Login with invalid password fails
- [ ] Login with non-existent roll number fails
- [ ] Logout clears session cookie
- [ ] `/api/auth/me` returns current user
- [ ] Accessing protected routes redirects to login

### Floor Preferences
- [ ] Can set preference before submission
- [ ] Cannot change preference after first submission
- [ ] Cannot join wing without setting preference
- [ ] Cannot create wing without setting preference
- [ ] Lock state prevents preference submission

### Wing Management
- [ ] Can create wing with unique name
- [ ] Cannot create more than one wing per student
- [ ] Can generate invite token
- [ ] Only wing creator can generate invites
- [ ] Lock state prevents wing creation

### Wing Invites
- [ ] Token format is correct (6char-26hex)
- [ ] Token is single-use
- [ ] Invite becomes invalid after use
- [ ] Cannot use same token twice

### Wing Join
- [ ] Can join with valid token
- [ ] Cannot join if floor preference doesn't match
- [ ] Cannot join if already member
- [ ] Cannot join if system locked
- [ ] Invalid token shows error

### Admin Functions
- [ ] Can access `/admin` only as admin
- [ ] Can toggle lock state
- [ ] Can generate temporary password
- [ ] Can export data as JSON
- [ ] Can export data as CSV

---

## 🐛 Debugging

### Check Build
```bash
npm run build
```
Should complete with ✓ and show all routes.

### Test API Endpoints Directly
```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"roll_no":"TEST001","password":"123456"}'

# Get preferences
curl -X GET http://localhost:3000/api/preferences \
  -H "Cookie: session=YOUR_JWT_TOKEN"
```

### View Logs
```bash
# In Supabase console:
# - Check "Logs" for any database errors
# - Check "Functions" if using edge functions
```

### Browser DevTools
- Check Network tab for failed requests
- Check Console for JavaScript errors
- Check Cookies for session token

---

## 📊 Sample Data Queries

### View All Students
```sql
SELECT * FROM students;
```

### View All Preferences
```sql
SELECT s.name, p.preferred_floor 
FROM preferences p
JOIN students s ON p.roll_no = s.roll_no;
```

### View All Wings
```sql
SELECT w.name, s.name as creator, w.preferred_floor, COUNT(wm.id) as members
FROM wings w
JOIN students s ON w.creator_roll_no = s.roll_no
LEFT JOIN wing_members wm ON w.id = wm.wing_id
GROUP BY w.id;
```

### View Wing Members
```sql
SELECT w.name, s.name as member
FROM wing_members wm
JOIN wings w ON wm.wing_id = w.id
JOIN students s ON wm.roll_no = s.roll_no;
```

### Check System Lock
```sql
SELECT locked FROM system_state WHERE id = 1;
```

---

## 🔧 Common Issues

### Issue: "Cannot find module"
**Solution:** Run `npm install` to ensure all dependencies are installed

### Issue: Supabase connection fails
**Solution:** 
- Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
- Check `NEXT_PUBLIC_SUPABASE_ANON_KEY` is valid
- Ensure RLS policies allow your role

### Issue: Can't login
**Solution:**
- Ensure student exists in `students` table
- Ensure user exists in `users` table
- Check password is correct 6 digits
- Verify JWT_SECRET is set

### Issue: Preferences endpoint returns 401
**Solution:**
- Check session cookie is being set
- Verify JWT token is valid in browser cookies
- Check middleware.ts is configured correctly

### Issue: Cannot join wing
**Solution:**
- Verify floor preference is set first
- Check floor preference matches wing's floor
- Ensure token is valid and unused
- Check if system is locked

---

## 📱 Frontend Routes

| Route | Purpose | Auth Required |
|-------|---------|---|
| `/login` | Login page | No |
| `/dashboard` | Student dashboard | Yes |
| `/preferences` | Floor preference form | Yes |
| `/wings` | Wing management hub | Yes |
| `/admin` | Admin dashboard | Yes (Admin only) |

---

## 💾 Deployment Checklist

Before deploying to production:

- [ ] Database schema created in Supabase
- [ ] RLS policies configured
- [ ] Environment variables set (no hardcoded secrets)
- [ ] Initial admin user created
- [ ] Test data seeded
- [ ] All 8 features tested end-to-end
- [ ] Build completes without errors: `npm run build`
- [ ] HTTPS enabled
- [ ] CORS configured if needed
- [ ] Monitoring set up for errors
- [ ] Backup strategy in place

---

## 📞 Support

### Key Files
- [IMPLEMENTATION_COMPLETE.md](../IMPLEMENTATION_COMPLETE.md) - Full feature documentation
- [DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md) - SQL schema and setup
- [lib/api-utils.ts](lib/api-utils.ts) - API utilities
- [lib/db-helpers.ts](lib/db-helpers.ts) - Database operations

### Getting Help
1. Check browser console for errors
2. Check Supabase logs for database issues
3. Review individual API route files for endpoint logic
4. Test endpoints with curl to isolate issues

---

## 🎯 Next Phase

After verifying all 8 features work:

1. **Room Allocation Algorithm** (Phase 9)
   - Input: Preferences + Wings + Current rooms
   - Output: Room assignments

2. **Optimization** (Phase 10)
   - Wing proximity considerations
   - Floor balance
   - Fairness metrics

3. **Final Assignment** (Phase 11)
   - Generate final dorm list
   - Export to institutional system
   - Communication to students

---

**Ready to test? Start with Step 1 in the Testing section above!**

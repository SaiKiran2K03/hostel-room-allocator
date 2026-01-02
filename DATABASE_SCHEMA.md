# Database Schema - Hostel Room Allocator

This file contains the SQL needed to set up all required tables in Supabase.

## Create Tables

### 1. Students Table
```sql
CREATE TABLE students (
  roll_no TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  current_room TEXT,
  current_floor TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. Users Table (Authentication)
```sql
CREATE TABLE users (
  roll_no TEXT PRIMARY KEY REFERENCES students(roll_no) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 3. Preferences Table
```sql
CREATE TABLE preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_no TEXT NOT NULL UNIQUE REFERENCES students(roll_no) ON DELETE CASCADE,
  preferred_floor TEXT NOT NULL CHECK (preferred_floor IN ('B', 'U')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_preferences_roll_no ON preferences(roll_no);
```

### 4. Wings Table
```sql
CREATE TABLE wings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  creator_roll_no TEXT NOT NULL REFERENCES students(roll_no) ON DELETE CASCADE,
  preferred_floor TEXT NOT NULL CHECK (preferred_floor IN ('B', 'U')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_wings_creator ON wings(creator_roll_no);
CREATE INDEX idx_wings_floor ON wings(preferred_floor);
```

### 5. Wing Members Table
```sql
CREATE TABLE wing_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wing_id UUID NOT NULL REFERENCES wings(id) ON DELETE CASCADE,
  roll_no TEXT NOT NULL REFERENCES students(roll_no) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(wing_id, roll_no)
);

CREATE INDEX idx_wing_members_wing ON wing_members(wing_id);
CREATE INDEX idx_wing_members_roll ON wing_members(roll_no);
```

### 6. Invites Table
```sql
CREATE TABLE invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wing_id UUID NOT NULL REFERENCES wings(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  used_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP + INTERVAL '7 days'
);

CREATE INDEX idx_invites_wing ON invites(wing_id);
CREATE INDEX idx_invites_token ON invites(token);
CREATE INDEX idx_invites_used ON invites(used_at);
```

### 7. System State Table
```sql
CREATE TABLE system_state (
  id INTEGER PRIMARY KEY DEFAULT 1,
  locked BOOLEAN DEFAULT false,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK (id = 1)  -- Only one row allowed
);

-- Insert default state
INSERT INTO system_state (id, locked) VALUES (1, false) ON CONFLICT (id) DO NOTHING;
```

---

## Row-Level Security (RLS) Policies

### Enable RLS
```sql
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE wings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wing_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_state ENABLE ROW LEVEL SECURITY;
```

### Students - Authenticated users can see all
```sql
CREATE POLICY "students_select" ON students
  FOR SELECT
  USING (auth.role() = 'authenticated');
```

### Users - Only self and admins
```sql
CREATE POLICY "users_select_self" ON users
  FOR SELECT
  USING (
    auth.role() = 'authenticated' 
    AND (
      roll_no = current_setting('app.current_roll_no') 
      OR is_admin = true
    )
  );

CREATE POLICY "users_update_admin" ON users
  FOR UPDATE
  USING (
    auth.role() = 'authenticated' 
    AND is_admin = true  -- Only admins can update
  );
```

### Preferences - Only own or admin
```sql
CREATE POLICY "preferences_select" ON preferences
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND (
      roll_no = current_setting('app.current_roll_no')
      OR EXISTS (
        SELECT 1 FROM users 
        WHERE roll_no = current_setting('app.current_roll_no')
        AND is_admin = true
      )
    )
  );

CREATE POLICY "preferences_insert" ON preferences
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND roll_no = current_setting('app.current_roll_no')
  );
```

### Wings - Authenticated users can read
```sql
CREATE POLICY "wings_select" ON wings
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "wings_insert" ON wings
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND creator_roll_no = current_setting('app.current_roll_no')
  );
```

### Wing Members - Authenticated users can read
```sql
CREATE POLICY "wing_members_select" ON wing_members
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "wing_members_insert" ON wing_members
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');
```

### Invites - Only creator or admin can see
```sql
CREATE POLICY "invites_select" ON invites
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND (
      EXISTS (
        SELECT 1 FROM wings 
        WHERE wings.id = invites.wing_id
        AND wings.creator_roll_no = current_setting('app.current_roll_no')
      )
      OR EXISTS (
        SELECT 1 FROM users 
        WHERE roll_no = current_setting('app.current_roll_no')
        AND is_admin = true
      )
    )
  );

CREATE POLICY "invites_insert" ON invites
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND EXISTS (
      SELECT 1 FROM wings 
      WHERE wings.id = invites.wing_id
      AND wings.creator_roll_no = current_setting('app.current_roll_no')
    )
  );
```

### System State - Only admins can update
```sql
CREATE POLICY "system_state_select" ON system_state
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "system_state_update" ON system_state
  FOR UPDATE
  USING (
    auth.role() = 'authenticated'
    AND EXISTS (
      SELECT 1 FROM users 
      WHERE roll_no = current_setting('app.current_roll_no')
      AND is_admin = true
    )
  );
```

---

## Sample Data

### Insert Test Students
```sql
INSERT INTO students (roll_no, name, email) VALUES
  ('TEST001', 'Alice Johnson', 'alice@college.edu'),
  ('TEST002', 'Bob Smith', 'bob@college.edu'),
  ('TEST003', 'Carol White', 'carol@college.edu'),
  ('TEST004', 'David Brown', 'david@college.edu'),
  ('TEST005', 'Emma Davis', 'emma@college.edu');
```

### Create Admin User
```sql
-- First insert into users (password is bcrypt hash of "123456")
INSERT INTO users (roll_no, password_hash, is_admin) VALUES
  ('ADMIN001', '$2a$10$...your_bcrypt_hash_here...', true);

-- Then ensure student exists
INSERT INTO students (roll_no, name, email) VALUES
  ('ADMIN001', 'Admin User', 'admin@college.edu')
  ON CONFLICT (roll_no) DO NOTHING;
```

---

## Indexes

The indexes listed above optimize for common queries:
- `idx_preferences_roll_no` - Fast lookup by student
- `idx_wings_creator` - List wings by creator
- `idx_wings_floor` - Filter by floor preference
- `idx_wing_members_wing` - Find members of a wing
- `idx_wing_members_roll` - Find wings for a student
- `idx_invites_wing` - Find invites for a wing
- `idx_invites_token` - Lookup by token
- `idx_invites_used` - Filter used vs unused

---

## Relationships

```
students (1) ────┬─────→ users (1)
                 ├─────→ preferences (1)
                 ├─────→ wings (1, creator)
                 └─────→ wing_members (many)

wings (1) ────┬──→ wing_members (many)
              └──→ invites (many)

invites (many) → wing_members (1)
```

---

## Backups & Maintenance

### Backup Strategy
- Enable point-in-time recovery in Supabase
- Daily automated backups
- Export data before major operations

### Monitoring
- Monitor table sizes with:
```sql
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

---

## Cleanup & Reset

### Clear All Data (Development Only)
```sql
DELETE FROM invites;
DELETE FROM wing_members;
DELETE FROM wings;
DELETE FROM preferences;
DELETE FROM users;
DELETE FROM students;
```

### Reset System Lock
```sql
UPDATE system_state SET locked = false WHERE id = 1;
```

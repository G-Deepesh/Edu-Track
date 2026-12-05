-- Pulse Share PostgreSQL Schema
-- Run with: psql "$DATABASE_URL" -f db/schema.sql

CREATE TABLE IF NOT EXISTS "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS account (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL,
  attendance_threshold integer NOT NULL DEFAULT 75,
  academic_year text NOT NULL DEFAULT '2026-27',
  semester text NOT NULL DEFAULT 'Semester 1',
  semester_start date,
  semester_end date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_memberships (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'class_teacher', 'hod')),
  department_id uuid REFERENCES erp_departments(id) ON DELETE SET NULL,
  student_number text UNIQUE,
  faculty_number text UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES erp_departments(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL,
  academic_year text NOT NULL DEFAULT '2026-27',
  semester text NOT NULL DEFAULT 'Semester 1',
  class_teacher_id text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES erp_departments(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  credits integer NOT NULL DEFAULT 3,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_class_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES erp_classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES erp_subjects(id) ON DELETE CASCADE,
  faculty_id text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT erp_class_subjects_class_subject_unique UNIQUE (class_id, subject_id)
);

CREATE TABLE IF NOT EXISTS erp_timetable_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_subject_id uuid NOT NULL REFERENCES erp_class_subjects(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL,
  starts_at time NOT NULL,
  ends_at time NOT NULL,
  room text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES erp_departments(id) ON DELETE CASCADE,
  author_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  title text NOT NULL,
  body text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hospital_alert_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL DEFAULT 'hospital-workspace',
  alert_type text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hospital_alert_preferences_alert_type_check CHECK (alert_type IN ('nearby_donors', 'nearby_blood_banks')),
  CONSTRAINT hospital_alert_preferences_user_alert_unique UNIQUE (user_id, alert_type)
);

CREATE TABLE IF NOT EXISTS hospital_blood_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL DEFAULT 'hospital-workspace',
  blood_group text NOT NULL,
  blood_component text NOT NULL,
  required_units integer NOT NULL,
  required_at timestamptz NOT NULL,
  priority text NOT NULL,
  status text NOT NULL DEFAULT 'Submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hospital_blood_requests_blood_group_check CHECK (blood_group IN ('A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−')),
  CONSTRAINT hospital_blood_requests_blood_component_check CHECK (blood_component IN ('Whole blood', 'Red blood cells', 'Platelets', 'Plasma', 'Cryoprecipitate')),
  CONSTRAINT hospital_blood_requests_required_units_check CHECK (required_units BETWEEN 1 AND 10000),
  CONSTRAINT hospital_blood_requests_priority_check CHECK (priority IN ('Routine', 'Urgent', 'Emergency'))
);

CREATE TABLE IF NOT EXISTS hospital_delivery_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL DEFAULT 'hospital-workspace',
  request_id uuid NOT NULL,
  delivery_status text NOT NULL DEFAULT 'Pending',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hospital_delivery_tracking_status_check CHECK (delivery_status IN ('Pending', 'Approved', 'Allocated', 'Dispatched', 'Received', 'Completed', 'Cancelled')),
  CONSTRAINT hospital_delivery_tracking_user_request_unique UNIQUE (user_id, request_id)
);

CREATE TABLE IF NOT EXISTS donor_request_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id text NOT NULL DEFAULT 'donor-workspace',
  request_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT donor_request_responses_donor_request_unique UNIQUE (donor_id, request_id)
);

CREATE TABLE IF NOT EXISTS donor_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id text NOT NULL UNIQUE DEFAULT 'donor-workspace',
  name text NOT NULL DEFAULT 'Alex Morgan',
  date_of_birth text NOT NULL DEFAULT '',
  blood_group text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  postal_code text NOT NULL DEFAULT '',
  aadhaar_last4 text NOT NULL DEFAULT '',
  aadhaar_status text NOT NULL DEFAULT 'Not verified',
  availability text NOT NULL DEFAULT 'available',
  photo_data_url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT donor_profiles_availability_check CHECK (availability IN ('available', 'unavailable')),
  CONSTRAINT donor_profiles_aadhaar_status_check CHECK (aadhaar_status IN ('Not verified', 'Format accepted', 'Verified'))
);

CREATE TABLE IF NOT EXISTS donor_notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id text NOT NULL UNIQUE DEFAULT 'donor-workspace',
  email boolean NOT NULL DEFAULT true,
  whatsapp boolean NOT NULL DEFAULT false,
  in_app boolean NOT NULL DEFAULT true,
  emergency boolean NOT NULL DEFAULT true,
  appointment_reminder boolean NOT NULL DEFAULT true,
  donation_reminder boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS donor_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id text NOT NULL DEFAULT 'donor-workspace',
  title text NOT NULL,
  detail text NOT NULL,
  category text NOT NULL DEFAULT 'system',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT donor_notifications_category_check CHECK (category IN ('appointment', 'emergency', 'reminder', 'system'))
);

CREATE TABLE IF NOT EXISTS blood_banks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  city text NOT NULL,
  address text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  distance_miles real NOT NULL DEFAULT 2.1,
  is_primary boolean NOT NULL DEFAULT false,
  verified boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS donation_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_code text NOT NULL,
  donor_id text NOT NULL DEFAULT 'donor-workspace',
  blood_bank_id uuid REFERENCES blood_banks(id) ON DELETE SET NULL,
  center_name text NOT NULL,
  donation_type text NOT NULL,
  units integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'Completed',
  donation_date timestamptz NOT NULL,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT donation_records_status_check CHECK (status IN ('Scheduled', 'Completed', 'Cancelled')),
  CONSTRAINT donation_records_units_check CHECK (units BETWEEN 1 AND 10)
);

CREATE TABLE IF NOT EXISTS blood_inventory_stock (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blood_bank_id uuid NOT NULL REFERENCES blood_banks(id) ON DELETE CASCADE,
  blood_group text NOT NULL,
  blood_component text NOT NULL,
  units integer NOT NULL DEFAULT 0,
  reserved integer NOT NULL DEFAULT 0,
  quarantined integer NOT NULL DEFAULT 0,
  reserve_target integer NOT NULL DEFAULT 10,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT blood_inventory_stock_group_check CHECK (blood_group IN ('A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−')),
  CONSTRAINT blood_inventory_stock_component_check CHECK (blood_component IN ('Whole blood', 'Red blood cells', 'Platelets', 'Plasma', 'Cryoprecipitate')),
  CONSTRAINT blood_inventory_stock_units_check CHECK (units >= 0),
  CONSTRAINT blood_inventory_stock_reserved_check CHECK (reserved >= 0),
  CONSTRAINT blood_inventory_stock_quarantined_check CHECK (quarantined >= 0),
  CONSTRAINT blood_inventory_stock_bank_group_component_unique UNIQUE (blood_bank_id, blood_group, blood_component)
);

CREATE TABLE IF NOT EXISTS inventory_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blood_bank_id uuid NOT NULL REFERENCES blood_banks(id) ON DELETE CASCADE,
  action text NOT NULL,
  action_type text NOT NULL,
  blood_group text NOT NULL,
  blood_component text NOT NULL,
  quantity integer NOT NULL,
  tone text NOT NULL DEFAULT 'neutral',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_transactions_tone_check CHECK (tone IN ('positive', 'negative', 'neutral')),
  CONSTRAINT inventory_transactions_quantity_check CHECK (quantity >= 1)
);

CREATE TABLE IF NOT EXISTS blood_unit_expiry_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_code text NOT NULL UNIQUE,
  blood_bank_id uuid NOT NULL REFERENCES blood_banks(id) ON DELETE CASCADE,
  blood_group text NOT NULL,
  blood_component text NOT NULL,
  units integer NOT NULL,
  collection_date text NOT NULL,
  expiry_date text NOT NULL,
  storage_location text NOT NULL,
  status text NOT NULL DEFAULT 'Active',
  alert_reviewed boolean NOT NULL DEFAULT false,
  disposal_code text,
  disposed_date text,
  disposal_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT blood_unit_expiry_records_status_check CHECK (status IN ('Active', 'Disposed')),
  CONSTRAINT blood_unit_expiry_records_units_check CHECK (units >= 1)
);

CREATE TABLE IF NOT EXISTS blood_bank_replenishment_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id text NOT NULL DEFAULT 'bloodbank-workspace',
  action_kind text NOT NULL,
  target_key text NOT NULL,
  blood_group text NOT NULL,
  units integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  notes text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT blood_bank_replenishment_kind_check CHECK (action_kind IN ('low_stock_review', 'replenishment_draft', 'transfer_request')),
  CONSTRAINT blood_bank_replenishment_workspace_kind_target_unique UNIQUE (workspace_id, action_kind, target_key)
);

CREATE TABLE IF NOT EXISTS blood_bank_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_user_id text NOT NULL DEFAULT 'hospital-workspace',
  blood_bank_id uuid NOT NULL REFERENCES blood_banks(id) ON DELETE CASCADE,
  blood_group text NOT NULL DEFAULT '',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'Sent',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS erp_faculty_time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  department_id uuid NOT NULL,
  work_date date NOT NULL DEFAULT CURRENT_DATE,
  check_in_at timestamptz,
  check_out_at timestamptz,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT erp_faculty_time_entries_user_date_unique UNIQUE (user_id, work_date),
  CONSTRAINT erp_faculty_time_entries_checkout_after_checkin CHECK (check_out_at IS NULL OR (check_in_at IS NOT NULL AND check_out_at >= check_in_at))
);

CREATE TABLE IF NOT EXISTS erp_academic_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES erp_departments(id) ON DELETE CASCADE,
  class_subject_id uuid REFERENCES erp_class_subjects(id) ON DELETE SET NULL,
  author_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  title text NOT NULL,
  body text NOT NULL,
  visibility text NOT NULL DEFAULT 'class',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

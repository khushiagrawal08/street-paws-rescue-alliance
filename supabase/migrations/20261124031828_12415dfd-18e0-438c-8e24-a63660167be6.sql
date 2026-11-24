CREATE TYPE public.pawsos_role AS ENUM ('reporter', 'volunteer', 'admin');
CREATE TYPE public.rescue_priority AS ENUM ('low', 'normal', 'high', 'urgent');
CREATE TYPE public.rescue_status AS ENUM ('open', 'assigned', 'in_progress', 'rescued', 'closed');

CREATE TABLE public.user_roles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.pawsos_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.has_role(_role public.pawsos_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
      AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(public.pawsos_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(public.pawsos_role) TO authenticated, service_role;
CREATE POLICY "Users can read their own roles and admins can read all roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.has_role('admin'));
CREATE POLICY "Admins can assign roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role('admin'));
CREATE POLICY "Admins can update roles"
  ON public.user_roles FOR UPDATE TO authenticated
  USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));
CREATE POLICY "Admins can remove roles"
  ON public.user_roles FOR DELETE TO authenticated
  USING (public.has_role('admin'));

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text UNIQUE,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile and admins can view profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR public.has_role('admin'));
CREATE POLICY "Users can update their own profile and admins can update profiles"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) OR public.has_role('admin'))
  WITH CHECK (id = (SELECT auth.uid()) OR public.has_role('admin'));

CREATE TABLE public.volunteers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  availability boolean NOT NULL DEFAULT false,
  latitude double precision,
  longitude double precision,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.volunteers TO authenticated;
GRANT ALL ON public.volunteers TO service_role;
ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Volunteers can view their own record and admins can view all"
  ON public.volunteers FOR SELECT TO authenticated
  USING (profile_id = (SELECT auth.uid()) OR public.has_role('admin'));
CREATE POLICY "Volunteers can create their own record"
  ON public.volunteers FOR INSERT TO authenticated
  WITH CHECK (profile_id = (SELECT auth.uid()) AND public.has_role('volunteer'));
CREATE POLICY "Volunteers can update their own record and admins can update all"
  ON public.volunteers FOR UPDATE TO authenticated
  USING ((profile_id = (SELECT auth.uid()) AND public.has_role('volunteer')) OR public.has_role('admin'))
  WITH CHECK ((profile_id = (SELECT auth.uid()) AND public.has_role('volunteer')) OR public.has_role('admin'));
CREATE POLICY "Admins can remove volunteer records"
  ON public.volunteers FOR DELETE TO authenticated
  USING (public.has_role('admin'));

CREATE TABLE public.ngos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  contact text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ngos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ngos TO authenticated;
GRANT ALL ON public.ngos TO service_role;
ALTER TABLE public.ngos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "NGO listings are publicly readable"
  ON public.ngos FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "Admins can add NGO listings"
  ON public.ngos FOR INSERT TO authenticated
  WITH CHECK (public.has_role('admin'));
CREATE POLICY "Admins can update NGO listings"
  ON public.ngos FOR UPDATE TO authenticated
  USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));
CREATE POLICY "Admins can remove NGO listings"
  ON public.ngos FOR DELETE TO authenticated
  USING (public.has_role('admin'));

CREATE TABLE public.rescue_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  animal_type text NOT NULL,
  condition text NOT NULL,
  description text NOT NULL,
  image_url text,
  latitude double precision,
  longitude double precision,
  priority public.rescue_priority NOT NULL DEFAULT 'normal',
  status public.rescue_status NOT NULL DEFAULT 'open',
  assigned_volunteer_id uuid REFERENCES public.volunteers(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rescue_requests TO authenticated;
GRANT ALL ON public.rescue_requests TO service_role;
ALTER TABLE public.rescue_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reporters volunteers and admins can view permitted rescue requests"
  ON public.rescue_requests FOR SELECT TO authenticated
  USING (
    reporter_id = (SELECT auth.uid())
    OR public.has_role('admin')
    OR (
      public.has_role('volunteer')
      AND EXISTS (
        SELECT 1
        FROM public.volunteers v
        WHERE v.profile_id = (SELECT auth.uid())
          AND (public.rescue_requests.status = 'open' OR public.rescue_requests.assigned_volunteer_id = v.id)
      )
    )
  );
CREATE POLICY "Reporters can create their own reports and admins can create requests"
  ON public.rescue_requests FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role('admin')
    OR (
      reporter_id = (SELECT auth.uid())
      AND public.has_role('reporter')
      AND status = 'open'
      AND assigned_volunteer_id IS NULL
    )
  );
CREATE POLICY "Assigned volunteers and admins can update rescue requests"
  ON public.rescue_requests FOR UPDATE TO authenticated
  USING (
    public.has_role('admin')
    OR (
      public.has_role('volunteer')
      AND EXISTS (
        SELECT 1
        FROM public.volunteers v
        WHERE v.id = public.rescue_requests.assigned_volunteer_id
          AND v.profile_id = (SELECT auth.uid())
      )
    )
  )
  WITH CHECK (
    public.has_role('admin')
    OR (
      public.has_role('volunteer')
      AND EXISTS (
        SELECT 1
        FROM public.volunteers v
        WHERE v.id = public.rescue_requests.assigned_volunteer_id
          AND v.profile_id = (SELECT auth.uid())
      )
    )
  );
CREATE POLICY "Admins can remove rescue requests"
  ON public.rescue_requests FOR DELETE TO authenticated
  USING (public.has_role('admin'));

CREATE TABLE public.rescue_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rescue_request_id uuid NOT NULL REFERENCES public.rescue_requests(id) ON DELETE CASCADE,
  volunteer_id uuid NOT NULL REFERENCES public.volunteers(id) ON DELETE RESTRICT,
  completion_notes text,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rescue_history TO authenticated;
GRANT ALL ON public.rescue_history TO service_role;
ALTER TABLE public.rescue_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reporters rescuers and admins can view rescue history"
  ON public.rescue_history FOR SELECT TO authenticated
  USING (
    public.has_role('admin')
    OR EXISTS (
      SELECT 1
      FROM public.rescue_requests r
      WHERE r.id = public.rescue_history.rescue_request_id
        AND r.reporter_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1
      FROM public.volunteers v
      WHERE v.id = public.rescue_history.volunteer_id
        AND v.profile_id = (SELECT auth.uid())
    )
  );
CREATE POLICY "Assigned volunteers and admins can add rescue history"
  ON public.rescue_history FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role('admin')
    OR (
      public.has_role('volunteer')
      AND EXISTS (
        SELECT 1
        FROM public.volunteers v
        JOIN public.rescue_requests r ON r.assigned_volunteer_id = v.id
        WHERE v.id = public.rescue_history.volunteer_id
          AND v.profile_id = (SELECT auth.uid())
          AND r.id = public.rescue_history.rescue_request_id
          AND r.status IN ('rescued', 'closed')
      )
    )
  );
CREATE POLICY "Admins can update rescue history"
  ON public.rescue_history FOR UPDATE TO authenticated
  USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));
CREATE POLICY "Admins can remove rescue history"
  ON public.rescue_history FOR DELETE TO authenticated
  USING (public.has_role('admin'));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER user_roles_set_updated_at BEFORE UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER volunteers_set_updated_at BEFORE UPDATE ON public.volunteers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER ngos_set_updated_at BEFORE UPDATE ON public.ngos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER rescue_requests_set_updated_at BEFORE UPDATE ON public.rescue_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER rescue_history_set_updated_at BEFORE UPDATE ON public.rescue_history FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.protect_rescue_request_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role('admin') AND (
    OLD.reporter_id IS DISTINCT FROM NEW.reporter_id
    OR OLD.animal_type IS DISTINCT FROM NEW.animal_type
    OR OLD.description IS DISTINCT FROM NEW.description
    OR OLD.image_url IS DISTINCT FROM NEW.image_url
    OR OLD.latitude IS DISTINCT FROM NEW.latitude
    OR OLD.longitude IS DISTINCT FROM NEW.longitude
    OR OLD.priority IS DISTINCT FROM NEW.priority
    OR OLD.assigned_volunteer_id IS DISTINCT FROM NEW.assigned_volunteer_id
  ) THEN
    RAISE EXCEPTION 'Volunteers may only update rescue progress fields.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER rescue_requests_protect_fields BEFORE UPDATE ON public.rescue_requests FOR EACH ROW EXECUTE FUNCTION public.protect_rescue_request_fields();

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.email,
    NEW.phone
  )
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, updated_at = now();

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'reporter')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER pawSOS_create_profile_and_reporter_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE INDEX user_roles_role_lookup_idx ON public.user_roles (role, user_id);
CREATE INDEX volunteers_available_idx ON public.volunteers (availability) WHERE availability = true;
CREATE INDEX volunteers_location_idx ON public.volunteers (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX ngos_name_idx ON public.ngos (name);
CREATE INDEX ngos_location_idx ON public.ngos (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX rescue_requests_reporter_created_idx ON public.rescue_requests (reporter_id, created_at DESC);
CREATE INDEX rescue_requests_status_created_idx ON public.rescue_requests (status, created_at DESC);
CREATE INDEX rescue_requests_assigned_volunteer_idx ON public.rescue_requests (assigned_volunteer_id) WHERE assigned_volunteer_id IS NOT NULL;
CREATE INDEX rescue_requests_location_idx ON public.rescue_requests (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX rescue_history_request_completed_idx ON public.rescue_history (rescue_request_id, completed_at DESC);
CREATE INDEX rescue_history_volunteer_completed_idx ON public.rescue_history (volunteer_id, completed_at DESC);

CREATE TRIGGER rescue_requests_guard_before_timestamp
  BEFORE UPDATE ON public.rescue_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
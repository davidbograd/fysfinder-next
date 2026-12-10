-- Records that admins were emailed about a verified signup.
-- Existing confirmed users are marked already-notified so a later login does not email again.
-- Unconfirmed profiles stay null and are notified when they verify.

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS admin_signup_notified_at timestamptz;

COMMENT ON COLUMN public.user_profiles.admin_signup_notified_at IS
  'When admins were emailed that this user verified their address. Null until that one-time send.';

UPDATE public.user_profiles AS profiles
SET admin_signup_notified_at = users.email_confirmed_at
FROM auth.users AS users
WHERE profiles.id = users.id
  AND profiles.admin_signup_notified_at IS NULL
  AND users.email_confirmed_at IS NOT NULL;

-- Authenticated clients can update their own profile. Keep this stamp service-role only
-- so a user cannot suppress or replay the admin notification.
CREATE OR REPLACE FUNCTION public.preserve_admin_signup_notified_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  request_role text;
BEGIN
  request_role := auth.role();

  IF request_role IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.admin_signup_notified_at := NULL;
    ELSE
      NEW.admin_signup_notified_at := OLD.admin_signup_notified_at;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS preserve_admin_signup_notified_at ON public.user_profiles;

CREATE TRIGGER preserve_admin_signup_notified_at
  BEFORE INSERT OR UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.preserve_admin_signup_notified_at();

-- Rollback
/**
-- DROP TRIGGER IF EXISTS preserve_admin_signup_notified_at ON public.user_profiles;
-- DROP FUNCTION IF EXISTS public.preserve_admin_signup_notified_at();
-- ALTER TABLE public.user_profiles DROP COLUMN IF EXISTS admin_signup_notified_at;
**/

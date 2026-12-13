-- Supabase removes the client's sessions when the user revokes a grant.
-- Check on every app permission read so an outstanding JWT cannot outlive it.
create or replace function ac_private.active_member()
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from public.ac_members m
    where m.user_id = auth.uid() and m.status = 'active'
  ) and not exists (
    select 1 from public.ac_revoked_sessions r
    where r.user_id = auth.uid() and r.session_id::text = auth.jwt()->>'session_id'
  ) and (
    auth.jwt()->>'client_id' is null or exists (
      select 1 from auth.sessions s
      where s.id = (auth.jwt()->>'session_id')::uuid
        and s.user_id = auth.uid()
        and s.oauth_client_id::text = auth.jwt()->>'client_id'
    )
  );
$$;

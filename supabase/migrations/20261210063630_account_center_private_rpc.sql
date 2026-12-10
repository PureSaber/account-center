-- Privileged operations live outside exposed API schemas. Public RPCs are SECURITY INVOKER.
grant usage on schema ac_private to anon;

alter function public.ac_has_app(text) set schema ac_private;
create function public.ac_has_app(p_app_id text) returns boolean
language sql security invoker set search_path='' as $$
  select ac_private.ac_has_app($1);
$$;
revoke all on function public.ac_has_app(text) from public,anon;
grant execute on function public.ac_has_app(text) to authenticated;

alter function public.ac_app_role(text) set schema ac_private;
create function public.ac_app_role(p_app_id text) returns text
language sql security invoker set search_path='' as $$
  select ac_private.ac_app_role($1);
$$;
revoke all on function public.ac_app_role(text) from public,anon;
grant execute on function public.ac_app_role(text) to authenticated;

alter function public.ac_dashboard() set schema ac_private;
create function public.ac_dashboard() returns jsonb
language sql security invoker set search_path='' as $$
  select ac_private.ac_dashboard();
$$;
revoke all on function public.ac_dashboard() from public,anon;
grant execute on function public.ac_dashboard() to authenticated;

alter function public.ac_update_profile(text) set schema ac_private;
create function public.ac_update_profile(p_display_name text) returns void
language sql security invoker set search_path='' as $$
  select ac_private.ac_update_profile($1);
$$;
revoke all on function public.ac_update_profile(text) from public,anon;
grant execute on function public.ac_update_profile(text) to authenticated;

alter function public.ac_create_invitation(text,text,jsonb) set schema ac_private;
create function public.ac_create_invitation(p_email text,p_token_hash text,p_grants jsonb) returns uuid
language sql security invoker set search_path='' as $$
  select ac_private.ac_create_invitation($1,$2,$3);
$$;
revoke all on function public.ac_create_invitation(text,text,jsonb) from public,anon;
grant execute on function public.ac_create_invitation(text,text,jsonb) to authenticated;

alter function public.ac_invite_matches(text,text) set schema ac_private;
create function public.ac_invite_matches(p_token_hash text,p_email text) returns boolean
language sql security invoker set search_path='' as $$
  select ac_private.ac_invite_matches($1,$2);
$$;
revoke all on function public.ac_invite_matches(text,text) from public,anon;
grant execute on function public.ac_invite_matches(text,text) to authenticated,anon;

alter function public.ac_accept_invitation(text) set schema ac_private;
create function public.ac_accept_invitation(p_token_hash text) returns void
language sql security invoker set search_path='' as $$
  select ac_private.ac_accept_invitation($1);
$$;
revoke all on function public.ac_accept_invitation(text) from public,anon;
grant execute on function public.ac_accept_invitation(text) to authenticated;

alter function public.ac_revoke_invitation(uuid) set schema ac_private;
create function public.ac_revoke_invitation(p_id uuid) returns void
language sql security invoker set search_path='' as $$
  select ac_private.ac_revoke_invitation($1);
$$;
revoke all on function public.ac_revoke_invitation(uuid) from public,anon;
grant execute on function public.ac_revoke_invitation(uuid) to authenticated;

alter function public.ac_member_status(uuid,text) set schema ac_private;
create function public.ac_member_status(p_user_id uuid,p_status text) returns void
language sql security invoker set search_path='' as $$
  select ac_private.ac_member_status($1,$2);
$$;
revoke all on function public.ac_member_status(uuid,text) from public,anon;
grant execute on function public.ac_member_status(uuid,text) to authenticated;

alter function public.ac_set_grant(uuid,text,text) set schema ac_private;
create function public.ac_set_grant(p_user_id uuid,p_app_id text,p_role text) returns void
language sql security invoker set search_path='' as $$
  select ac_private.ac_set_grant($1,$2,$3);
$$;
revoke all on function public.ac_set_grant(uuid,text,text) from public,anon;
grant execute on function public.ac_set_grant(uuid,text,text) to authenticated;

alter function public.ac_revoke_member_sessions(uuid) set schema ac_private;
create function public.ac_revoke_member_sessions(p_user_id uuid) returns void
language sql security invoker set search_path='' as $$
  select ac_private.ac_revoke_member_sessions($1);
$$;
revoke all on function public.ac_revoke_member_sessions(uuid) from public,anon;
grant execute on function public.ac_revoke_member_sessions(uuid) to authenticated;

alter function public.ac_save_application(text,text,text,text,text,text,boolean) set schema ac_private;
create function public.ac_save_application(p_id text,p_name text,p_description text,p_url text,p_client_id text,p_redirect_uri text,p_active boolean) returns void
language sql security invoker set search_path='' as $$
  select ac_private.ac_save_application($1,$2,$3,$4,$5,$6,$7);
$$;
revoke all on function public.ac_save_application(text,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.ac_save_application(text,text,text,text,text,text,boolean) to authenticated;

notify pgrst,'reload schema';

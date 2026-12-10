-- Account-center data is separate from LearnPath's profiles and roadmaps.
create schema ac_private;
revoke all on schema ac_private from public, anon;
grant usage on schema ac_private to authenticated;

create table public.ac_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'member' check (role in ('owner','member')),
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now()
);
create unique index ac_single_owner on public.ac_members(role) where role='owner';
create table public.ac_applications (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{1,39}$'),
  name text not null check (length(name) between 1 and 60),
  description text not null default '' check (length(description)<=200),
  url text,
  oauth_client_id text unique,
  oauth_redirect_uri text,
  color text not null default 'teal',
  icon text not null default 'grid',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.ac_app_grants (
  user_id uuid not null references public.ac_members(user_id) on delete cascade,
  app_id text not null references public.ac_applications(id) on delete cascade,
  role text not null default 'member' check (role in ('member','admin')),
  primary key(user_id,app_id)
);
create table public.ac_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email=lower(trim(email)) and email like '%@%'),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  grants jsonb not null,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  created_by uuid not null references auth.users(id),
  accepted_by uuid references auth.users(id),
  expires_at timestamptz not null default now()+interval '7 days',
  created_at timestamptz not null default now()
);
create table public.ac_revoked_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.ac_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id),
  action text not null,
  target text not null,
  created_at timestamptz not null default now()
);
create index ac_grants_app_idx on public.ac_app_grants(app_id);
create index ac_invitation_pending_idx on public.ac_invitations(email) where status='pending';
create index ac_audit_created_idx on public.ac_audit(created_at desc);

alter table public.ac_members enable row level security;
alter table public.ac_applications enable row level security;
alter table public.ac_app_grants enable row level security;
alter table public.ac_invitations enable row level security;
alter table public.ac_revoked_sessions enable row level security;
alter table public.ac_audit enable row level security;
revoke all on public.ac_members, public.ac_applications, public.ac_app_grants,
  public.ac_invitations, public.ac_revoked_sessions, public.ac_audit from anon, authenticated;
grant select on public.ac_members,public.ac_applications,public.ac_app_grants to authenticated;

create function ac_private.active_member() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.ac_members m where m.user_id=auth.uid() and m.status='active')
    and not exists(select 1 from public.ac_revoked_sessions r where r.user_id=auth.uid() and r.session_id::text=auth.jwt()->>'session_id');
$$;
create function ac_private.is_owner() returns boolean language sql stable security definer set search_path='' as $$
  select ac_private.active_member() and (auth.jwt()->>'client_id') is null
    and exists(select 1 from public.ac_members where user_id=auth.uid() and role='owner');
$$;
create function ac_private.require_owner() returns void language plpgsql security definer set search_path='' as $$
begin
  if not ac_private.is_owner() then raise exception '仅所有者可以执行此操作。' using errcode='42501'; end if;
end;
$$;
create function ac_private.log(p_action text,p_target text) returns void language sql security definer set search_path='' as $$
  insert into public.ac_audit(actor_id,action,target) values(auth.uid(),p_action,p_target);
$$;
create function public.ac_has_app(p_app_id text) returns boolean language sql stable security definer set search_path='' as $$
  select ac_private.active_member() and exists (
    select 1 from public.ac_applications a where a.id=p_app_id and a.active
      and ((auth.jwt()->>'client_id') is null or a.oauth_client_id=auth.jwt()->>'client_id')
      and (exists(select 1 from public.ac_members where user_id=auth.uid() and role='owner') or exists(select 1 from public.ac_app_grants g where g.user_id=auth.uid() and g.app_id=a.id))
  );
$$;
create function public.ac_app_role(p_app_id text) returns text language sql stable security definer set search_path='' as $$
  select case when not public.ac_has_app(p_app_id) then null when exists(select 1 from public.ac_members where user_id=auth.uid() and role='owner') then 'admin'
    else (select role from public.ac_app_grants where user_id=auth.uid() and app_id=p_app_id) end;
$$;
create policy ac_member_read on public.ac_members for select to authenticated
  using(ac_private.active_member() and (user_id=auth.uid() or ac_private.is_owner()));
create policy ac_application_read on public.ac_applications for select to authenticated
  using(ac_private.is_owner() or public.ac_has_app(id));
create policy ac_grant_read on public.ac_app_grants for select to authenticated
  using(ac_private.active_member() and (user_id=auth.uid() or ac_private.is_owner()));

create function public.ac_dashboard() returns jsonb language plpgsql security definer set search_path='' as $$
declare own boolean; profile jsonb;
begin
  if auth.uid() is null then raise exception '请先登录。' using errcode='42501'; end if;
  if not ac_private.active_member() then
    return jsonb_build_object('member',null,'apps','[]'::jsonb,'members','[]'::jsonb,'invitations','[]'::jsonb,'sessions','[]'::jsonb,'audit','[]'::jsonb);
  end if;
  own := ac_private.is_owner();
  select jsonb_build_object('user_id',m.user_id,'email',u.email,'display_name',m.display_name,
    'avatar_url',coalesce(u.raw_user_meta_data->>'avatar_url',''),'role',m.role,'status',m.status,'created_at',m.created_at)
    into profile from public.ac_members m join auth.users u on u.id=m.user_id where m.user_id=auth.uid();
  return jsonb_build_object(
    'member',profile,
    'apps',(select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at),'[]'::jsonb) from (
      select a.*,coalesce(g.role,case when own then 'admin' else 'member' end) as app_role,public.ac_has_app(a.id) as access
      from public.ac_applications a left join public.ac_app_grants g on g.app_id=a.id and g.user_id=auth.uid()
      where own or public.ac_has_app(a.id)
    ) t),
    'members',case when own then (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at),'[]'::jsonb) from (
      select m.*,u.email,coalesce(u.raw_user_meta_data->>'avatar_url','') as avatar_url,
        (select coalesce(jsonb_agg(jsonb_build_object('app_id',g.app_id,'role',g.role)),'[]'::jsonb) from public.ac_app_grants g where g.user_id=m.user_id) as grants
      from public.ac_members m join auth.users u on u.id=m.user_id
    ) t) else '[]'::jsonb end,
    'invitations',case when own then (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc),'[]'::jsonb) from (
      select id,email,status,grants,expires_at,created_at from public.ac_invitations order by created_at desc limit 50
    ) t) else '[]'::jsonb end,
    'sessions',(select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc),'[]'::jsonb) from (
      select s.id,s.created_at,s.refreshed_at at time zone 'UTC' as refreshed_at,s.user_agent,(s.id::text=auth.jwt()->>'session_id') as current,
        exists(select 1 from public.ac_revoked_sessions r where r.session_id=s.id) as revoked
      from auth.sessions s where s.user_id=auth.uid() order by s.created_at desc limit 30
    ) t),
    'audit',case when own then (select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (
      select id,action,target,created_at from public.ac_audit order by created_at desc limit 30
    ) t) else '[]'::jsonb end
  );
end;
$$;

create function public.ac_update_profile(p_display_name text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not ac_private.active_member() then raise exception '当前账号没有访问权限。' using errcode='42501'; end if;
  if length(trim(p_display_name)) not between 1 and 60 then raise exception '显示名称需要1至60个字符。'; end if;
  update public.ac_members set display_name=trim(p_display_name) where user_id=auth.uid();
end;
$$;

create function public.ac_create_invitation(p_email text,p_token_hash text,p_grants jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid; g jsonb;
begin
  perform ac_private.require_owner();
  if jsonb_typeof(p_grants) is distinct from 'array' or jsonb_array_length(p_grants)=0 then raise exception '请至少选择一个应用。'; end if;
  for g in select value from jsonb_array_elements(p_grants) loop
    if (g->>'role') is null or (g->>'role') not in ('member','admin') or not exists(select 1 from public.ac_applications where id=g->>'app_id' and active) then
      raise exception '邀请包含无效应用或角色。';
    end if;
  end loop;
  if (select count(*)<>count(distinct value->>'app_id') from jsonb_array_elements(p_grants)) then raise exception '邀请应用不能重复。'; end if;
  insert into public.ac_invitations(email,token_hash,grants,created_by) values(lower(trim(p_email)),p_token_hash,p_grants,auth.uid()) returning id into result;
  perform ac_private.log('创建邀请',lower(trim(p_email)));
  return result;
end;
$$;
create function public.ac_invite_matches(p_token_hash text,p_email text) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.ac_invitations where token_hash=p_token_hash and email=lower(trim(p_email)) and status='pending' and expires_at>now());
$$;
create function public.ac_accept_invitation(p_token_hash text) returns void language plpgsql security definer set search_path='' as $$
declare invitation public.ac_invitations; address text; confirmed timestamptz; g jsonb;
begin
  if auth.uid() is null then raise exception '请先登录受邀邮箱。' using errcode='42501'; end if;
  select email,email_confirmed_at into address,confirmed from auth.users where id=auth.uid();
  if confirmed is null then raise exception '请先完成邮箱验证。'; end if;
  select * into invitation from public.ac_invitations where token_hash=p_token_hash for update;
  if not found or invitation.status<>'pending' or invitation.expires_at<=now() then raise exception '邀请已过期、已使用或已撤回。'; end if;
  if lower(address)<>invitation.email then raise exception '请使用收到邀请的邮箱登录。' using errcode='42501'; end if;
  if exists(select 1 from public.ac_members where user_id=auth.uid() and status='suspended') then raise exception '账号已停用，请联系所有者。' using errcode='42501'; end if;
  insert into public.ac_members(user_id,display_name) values(auth.uid(),split_part(address,'@',1)) on conflict(user_id) do nothing;
  for g in select value from jsonb_array_elements(invitation.grants) loop
    if not exists(select 1 from public.ac_applications where id=g->>'app_id' and active) then raise exception '邀请中的应用已停用，请联系所有者。'; end if;
    insert into public.ac_app_grants(user_id,app_id,role) values(auth.uid(),g->>'app_id',g->>'role')
      on conflict(user_id,app_id) do update set role=excluded.role;
  end loop;
  update public.ac_invitations set status='accepted',accepted_by=auth.uid() where id=invitation.id;
  perform ac_private.log('接受邀请',invitation.id::text);
end;
$$;
create function public.ac_revoke_invitation(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform ac_private.require_owner();
  update public.ac_invitations set status='revoked' where id=p_id and status='pending';
  if not found then raise exception '该邀请已不处于待接受状态。'; end if;
  perform ac_private.log('撤回邀请',p_id::text);
end;
$$;
create function public.ac_member_status(p_user_id uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform ac_private.require_owner();
  if p_user_id=auth.uid() then raise exception '所有者账号保持启用。'; end if;
  if p_status not in ('active','suspended') or p_status is null then raise exception '无效账号状态。'; end if;
  update public.ac_members set status=p_status where user_id=p_user_id;
  if not found then raise exception '成员不存在。'; end if;
  perform ac_private.log(case when p_status='active' then '启用成员' else '停用成员' end,p_user_id::text);
end;
$$;
create function public.ac_set_grant(p_user_id uuid,p_app_id text,p_role text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform ac_private.require_owner();
  if exists(select 1 from public.ac_members where user_id=p_user_id and role='owner') then raise exception '所有者自动拥有应用管理权限。'; end if;
  if p_role is null then delete from public.ac_app_grants where user_id=p_user_id and app_id=p_app_id;
  elsif p_role in ('member','admin') then
    insert into public.ac_app_grants(user_id,app_id,role) values(p_user_id,p_app_id,p_role) on conflict(user_id,app_id) do update set role=excluded.role;
  else raise exception '无效应用角色。'; end if;
  perform ac_private.log('调整应用权限',p_user_id::text||':'||p_app_id||':'||coalesce(p_role,'none'));
end;
$$;
create function public.ac_revoke_member_sessions(p_user_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform ac_private.require_owner();
  if p_user_id=auth.uid() then raise exception '请在登录设备页面管理自己的会话。'; end if;
  if not exists(select 1 from public.ac_members where user_id=p_user_id) then raise exception '成员不存在。'; end if;
  insert into public.ac_revoked_sessions(session_id,user_id) select id,user_id from auth.sessions where user_id=p_user_id on conflict do nothing;
  perform ac_private.log('撤销成员会话',p_user_id::text);
end;
$$;
create function public.ac_save_application(p_id text,p_name text,p_description text,p_url text,p_client_id text,p_redirect_uri text,p_active boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  perform ac_private.require_owner();
  if p_url is not null and (p_url !~ '^https://' and p_url !~ '^http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/|$)') then raise exception '应用地址需要HTTPS。'; end if;
  if p_redirect_uri is not null and (p_redirect_uri !~ '^https://' and p_redirect_uri !~ '^http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/|$)') then raise exception '回调地址需要HTTPS。'; end if;
  insert into public.ac_applications(id,name,description,url,oauth_client_id,oauth_redirect_uri,active) values(p_id,trim(p_name),p_description,p_url,p_client_id,p_redirect_uri,p_active)
    on conflict(id) do update set name=excluded.name,description=excluded.description,url=excluded.url,oauth_client_id=excluded.oauth_client_id,oauth_redirect_uri=excluded.oauth_redirect_uri,active=excluded.active;
  perform ac_private.log('保存应用配置',p_id);
end;
$$;

-- Helpers are only callable inside the private schema; API functions check identity themselves.
revoke all on all functions in schema ac_private from public,anon,authenticated;
grant execute on function ac_private.active_member(),ac_private.is_owner() to authenticated;
revoke all on function public.ac_app_role(text),public.ac_has_app(text),public.ac_dashboard(),public.ac_update_profile(text),
  public.ac_create_invitation(text,text,jsonb),public.ac_accept_invitation(text),public.ac_revoke_invitation(uuid),
  public.ac_member_status(uuid,text),public.ac_set_grant(uuid,text,text),public.ac_revoke_member_sessions(uuid),
  public.ac_save_application(text,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.ac_app_role(text),public.ac_has_app(text),public.ac_dashboard(),public.ac_update_profile(text),
  public.ac_create_invitation(text,text,jsonb),public.ac_accept_invitation(text),public.ac_revoke_invitation(uuid),
  public.ac_member_status(uuid,text),public.ac_set_grant(uuid,text,text),public.ac_revoke_member_sessions(uuid),
  public.ac_save_application(text,text,text,text,text,text,boolean) to authenticated;
revoke all on function public.ac_invite_matches(text,text) from public;
grant execute on function public.ac_invite_matches(text,text) to anon,authenticated;

insert into public.ac_applications(id,name,description,color,icon) values
 ('learnpath','LearnPath','把学习目标变成清晰的路线，持续记录每一步。','teal','route'),
 ('blog','海月的小汤屋','生活、游戏与想法，以及属于你的阅读进度。','amber','book');

notify pgrst,'reload schema';

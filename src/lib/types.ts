export type AppRole = "member" | "admin";
export type CenterApp = {
  id: string;
  name: string;
  description: string;
  url: string | null;
  color: string;
  icon: string;
  oauth_client_id: string | null;
  oauth_redirect_uri: string | null;
  active: boolean;
  app_role: AppRole;
  access: boolean;
};
export type Member = {
  user_id: string;
  email: string;
  display_name: string;
  avatar_url: string;
  role: "owner" | "member";
  status: "active" | "suspended";
  created_at: string;
  grants: { app_id: string; role: AppRole }[];
};
export type Invitation = {
  id: string;
  email: string;
  status: "pending" | "accepted" | "revoked";
  expires_at: string;
  created_at: string;
  grants: { app_id: string; role: AppRole }[];
};
export type DeviceSession = {
  id: string;
  created_at: string;
  refreshed_at: string | null;
  user_agent: string | null;
  current: boolean;
  revoked: boolean;
};
export type AuditEntry = {
  id: string;
  action: string;
  target: string;
  created_at: string;
};
export type Dashboard = {
  member: Member | null;
  apps: CenterApp[];
  members: Member[];
  invitations: Invitation[];
  sessions: DeviceSession[];
  audit: AuditEntry[];
};
export type ActionState = {
  error?: string;
  success?: string;
  invitationUrl?: string;
};

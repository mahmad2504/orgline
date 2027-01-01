export type User = {
  id: string;
  email: string;
  name: string;
  username: string | null;
  isAdmin: boolean;
};

export type JobTitle = {
  id: string;
  name: string;
  sortOrder: number;
  canUpdateSubtree: boolean;
};

export type Person = {
  id: string;
  email: string;
  name: string;
  jobTitleId: string;
  photoPath: string | null;
  managerId: string | null;
  userId: string | null;
  loginEnabled: boolean;
};

export type PersonWithTitle = Person & {
  titleName: string;
  canUpdateSubtree: boolean;
};

export type TeamReport = PersonWithTitle & {
  inviteAccepted: boolean;
  inviteExpired: boolean;
  inviteToken: string | null;
  reportCount: number;
};

export type Invite = {
  id: string;
  token: string;
  email: string;
  personId: string;
  invitedByUserId: string;
  expiresAt: string;
  acceptedAt: string | null;
};

export type ChartNode = {
  id: string;
  name: string;
  email: string;
  titleName: string;
  photoUrl: string | null;
  reportCount: number;
  canUpdateSubtree: boolean;
  children: ChartNode[];
  childrenLoaded: boolean;
};

export type ChartSearchHit = {
  id: string;
  name: string;
  email: string;
  titleName: string;
};

export type ChartFocusPayload = {
  pathIds: string[];
  branches: Record<string, ChartNode[]>;
};

export type PageResult<T> = {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export type AdminPersonRow = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  titleName: string;
  canUpdateSubtree: boolean;
  inviteToken: string | null;
  inviteAccepted: boolean;
  inviteExpired: boolean;
  resetToken: string | null;
  reportCount: number;
  signedIn: boolean;
  hasCredentials: boolean;
  loginEnabled: boolean;
};

export type ActionState = {
  error?: string;
  link?: string;
  message?: string;
  inviteeName?: string;
  inviteeEmail?: string;
};

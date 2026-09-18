// web/src/api/types.ts
export interface User {
  id: number;
  email: string;
  name: string;
  role: 'user' | 'admin' | 'global_admin';
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
  tenantId: number;
}

export interface Article {
  id: number;
  title: string;
  slug: string;
  contentType: string;
  summary?: string;
  category?: string;
  status: 'draft' | 'published' | 'archived';
  version: number;
  viewCount: number;
  authorId: number;
  tenantId: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  htmlContentCache?: string;
  isDeleted: boolean;
  tags?: string[];
}

export interface Group {
  id: number;
  name: string;
  slug: string;
  parentGroupId?: number;
  metadataJson?: string;
  tenantId: number;
  createdAt: string;
  updatedAt: string;
  children?: Group[];
}

export interface GroupTreeNode extends Group {
  children?: GroupTreeNode[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  expiresAt: number;
}

export interface User {
  id: number;
  email: string;
  name: string;
  role: 'global_admin' | 'admin' | 'user';
  groupCount?: number;
  groups?: Array<{
    id: number;
    name: string;
    parentGroupId?: number;
    tenantId: number;
  }>;
}

export interface GroupTreeNode {
  id: number;
  name: string;
  slug?: string;
  parentId?: number;
  parentGroupId?: number;
  children?: GroupTreeNode[];
  metadataJson?: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}
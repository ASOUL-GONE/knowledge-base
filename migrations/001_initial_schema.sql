-- ============================================================
-- KNOWLEDGE BASE DATABASE SCHEMA
-- Multi-tenant SaaS with Granular Permissions & DOCX Processing
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "ltree";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TENANTS (Companies/Organizations)
-- ============================================================

CREATE TABLE tenants (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    subscription_tier VARCHAR(50) DEFAULT 'free',
    max_users INTEGER DEFAULT 10,
    max_storage_mb INTEGER DEFAULT 1024,
    is_active BOOLEAN DEFAULT TRUE,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_tenants_slug ON tenants(slug);
CREATE INDEX idx_tenants_active ON tenants(is_active);

-- ============================================================
-- ORGANIZATION GROUPS (Hierarchical Structure)
-- ============================================================

CREATE TABLE organization_groups (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    parent_group_id INTEGER REFERENCES organization_groups(id),
    external_id VARCHAR(255),
    metadata JSONB DEFAULT '{}',
    path ltree,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_org_groups_tenant_slug UNIQUE (tenant_id, slug),
    CONSTRAINT unique_org_groups_external_id UNIQUE (external_id)
);

CREATE INDEX idx_org_groups_path ON organization_groups USING gist(path);
CREATE INDEX idx_org_groups_tenant_parent ON organization_groups(tenant_id, parent_group_id);
CREATE INDEX idx_org_groups_tenant_slug ON organization_groups(tenant_id, slug);

-- ============================================================
-- USERS
-- ============================================================

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255),
    external_id VARCHAR(255),
    auth_provider VARCHAR(50) DEFAULT 'local',
    role VARCHAR(50) DEFAULT 'user',
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_users_tenant_email UNIQUE (tenant_id, email)
);

CREATE INDEX idx_users_tenant_email ON users(tenant_id, email);
CREATE INDEX idx_users_tenant_role ON users(tenant_id, role);
CREATE INDEX idx_users_active ON users(is_active);

-- ============================================================
-- USER-GROUP RELATIONSHIPS
-- ============================================================

CREATE TABLE user_groups (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    group_id INTEGER REFERENCES organization_groups(id) ON DELETE CASCADE,
    is_primary BOOLEAN DEFAULT FALSE,
    joined_at TIMESTAMP DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    
    CONSTRAINT unique_user_groups_user_group UNIQUE (user_id, group_id)
);

CREATE INDEX idx_user_groups_user ON user_groups(user_id);
CREATE INDEX idx_user_groups_group ON user_groups(group_id);

-- ============================================================
-- ARTICLES
-- ============================================================

CREATE TABLE articles (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) NOT NULL,
    content_type VARCHAR(50) DEFAULT 'docx',
    docx_file_path VARCHAR(500),
    html_content_cache TEXT,
    docx_checksum VARCHAR(64),
    html_checksum VARCHAR(64),
    author_id INTEGER REFERENCES users(id),
    category VARCHAR(255),
    summary TEXT,
    status VARCHAR(50) DEFAULT 'draft',
    version INTEGER DEFAULT 1,
    view_count INTEGER DEFAULT 0,
    is_deleted BOOLEAN DEFAULT FALSE,
    soft_deleted_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    published_at TIMESTAMP,
    html_last_generated_at TIMESTAMP,
    
    CONSTRAINT unique_articles_tenant_slug UNIQUE (tenant_id, slug)
);

CREATE INDEX idx_articles_tenant_status ON articles(tenant_id, status);
CREATE INDEX idx_articles_author ON articles(author_id);
CREATE INDEX idx_articles_created ON articles(created_at DESC);
CREATE INDEX idx_articles_docx_checksum ON articles(docx_checksum);
CREATE INDEX idx_articles_tenant_published ON articles(tenant_id, status, published_at DESC);

-- ============================================================
-- ARTICLE VERSION HISTORY (Git-like)
-- ============================================================

CREATE TABLE article_versions (
    id SERIAL PRIMARY KEY,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    title VARCHAR(500),
    content_type VARCHAR(50),
    docx_file_path VARCHAR(500),
    html_content TEXT,
    docx_checksum VARCHAR(64),
    html_checksum VARCHAR(64),
    changed_by INTEGER REFERENCES users(id),
    change_message VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_article_versions_article_version UNIQUE (article_id, version)
);

CREATE INDEX idx_article_versions_article ON article_versions(article_id, version DESC);

-- ============================================================
-- PERMISSIONS - GROUP LEVEL
-- ============================================================

CREATE TABLE article_group_permissions (
    id SERIAL PRIMARY KEY,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    group_id INTEGER REFERENCES organization_groups(id) ON DELETE CASCADE,
    permission_level VARCHAR(50) DEFAULT 'view',
    inherited_from_group_id INTEGER REFERENCES organization_groups(id),
    granted_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_article_group_permissions_article_group UNIQUE (article_id, group_id)
);

CREATE INDEX idx_article_group_permissions_article ON article_group_permissions(article_id);
CREATE INDEX idx_article_group_permissions_group ON article_group_permissions(group_id);

-- ============================================================
-- PERMISSIONS - INDIVIDUAL USER LEVEL
-- ============================================================

CREATE TABLE article_user_permissions (
    id SERIAL PRIMARY KEY,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    permission_level VARCHAR(50) DEFAULT 'view',
    granted_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_article_user_permissions_article_user UNIQUE (article_id, user_id)
);

CREATE INDEX idx_article_user_permissions_article ON article_user_permissions(article_id);
CREATE INDEX idx_article_user_permissions_user ON article_user_permissions(user_id);

-- ============================================================
-- TAGS
-- ============================================================

CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    color VARCHAR(7),
    created_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_tags_tenant_name UNIQUE (tenant_id, name),
    CONSTRAINT unique_tags_tenant_slug UNIQUE (tenant_id, slug)
);

CREATE INDEX idx_tags_tenant ON tags(tenant_id);

-- ============================================================
-- ARTICLE-TAG RELATIONSHIP
-- ============================================================

CREATE TABLE article_tags (
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (article_id, tag_id)
);

CREATE INDEX idx_article_tags_article ON article_tags(article_id);
CREATE INDEX idx_article_tags_tag ON article_tags(tag_id);

-- ============================================================
-- ACTIVITY LOG (Audit Trail)
-- ============================================================

CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_tenant ON activity_logs(tenant_id);
CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_resource ON activity_logs(resource_type, resource_id);
CREATE INDEX idx_activity_logs_date ON activity_logs(created_at DESC);

-- ============================================================
-- HTML GENERATION QUEUE (Background Processing)
-- ============================================================

CREATE TABLE html_generation_queue (
    id SERIAL PRIMARY KEY,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    docx_file_path VARCHAR(500),
    status VARCHAR(50) DEFAULT 'pending',
    priority INTEGER DEFAULT 0,
    attempts INTEGER DEFAULT 0,
    last_attempt_at TIMESTAMP,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP
);

CREATE INDEX idx_html_queue_status ON html_generation_queue(status);
CREATE INDEX idx_html_queue_priority ON html_generation_queue(priority DESC, created_at ASC);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Default tenant for first company
INSERT INTO tenants (name, slug, subscription_tier) VALUES
('Default Tenant', 'default', 'enterprise');

// Status enum and configuration
export const STATUS = {
  REPORTED: 'REPORTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
  CANCELLED: 'CANCELLED',
  ON_HOLD: 'ON_HOLD'
};

export const STATUS_CONFIG = {
  [STATUS.REPORTED]: {
    label: 'Reported',
    color: 'bg-gray-100 text-gray-800',
    badgeColor: 'badge-secondary'
  },
  [STATUS.UNDER_REVIEW]: {
    label: 'Under Review',
    color: 'bg-blue-100 text-blue-800',
    badgeColor: 'badge-info'
  },
  [STATUS.ASSIGNED]: {
    label: 'Assigned',
    color: 'bg-purple-100 text-purple-800',
    badgeColor: 'badge-primary'
  },
  [STATUS.IN_PROGRESS]: {
    label: 'In Progress',
    color: 'bg-yellow-100 text-yellow-800',
    badgeColor: 'badge-warning'
  },
  [STATUS.RESOLVED]: {
    label: 'Resolved',
    color: 'bg-green-100 text-green-800',
    badgeColor: 'badge-success'
  },
  [STATUS.CLOSED]: {
    label: 'Closed',
    color: 'bg-gray-100 text-gray-600',
    badgeColor: 'badge-secondary'
  },
  [STATUS.REOPENED]: {
    label: 'Reopened',
    color: 'bg-orange-100 text-orange-800',
    badgeColor: 'badge-warning'
  },
  [STATUS.CANCELLED]: {
    label: 'Cancelled',
    color: 'bg-red-100 text-red-800',
    badgeColor: 'badge-danger'
  },
  [STATUS.ON_HOLD]: {
    label: 'On Hold',
    color: 'bg-gray-100 text-gray-800',
    badgeColor: 'badge-secondary'
  }
};

// Priority enum and configuration
export const PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL'
};

export const PRIORITY_CONFIG = {
  [PRIORITY.LOW]: {
    label: 'Low',
    color: 'bg-green-100 text-green-800',
    badgeColor: 'badge-success',
    icon: '⬇️'
  },
  [PRIORITY.MEDIUM]: {
    label: 'Medium',
    color: 'bg-yellow-100 text-yellow-800',
    badgeColor: 'badge-warning',
    icon: '➡️'
  },
  [PRIORITY.HIGH]: {
    label: 'High',
    color: 'bg-orange-100 text-orange-800',
    badgeColor: 'badge-warning',
    icon: '⬆️'
  },
  [PRIORITY.CRITICAL]: {
    label: 'Critical',
    color: 'bg-red-100 text-red-800',
    badgeColor: 'badge-danger',
    icon: '🔥'
  }
};

// User roles
export const ROLE = {
  STUDENT: 'STUDENT',
  FACULTY: 'FACULTY',
  EMPLOYEE: 'EMPLOYEE',
  DEPARTMENT_HEAD: 'DEPARTMENT_HEAD',
  MANAGER: 'MANAGER',
  TECHNICIAN: 'TECHNICIAN',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN'
};

export const ROLE_ROUTES = {
  [ROLE.STUDENT]: '/student/dashboard',
  [ROLE.FACULTY]: '/faculty/dashboard',
  [ROLE.EMPLOYEE]: '/employee/dashboard',
  [ROLE.DEPARTMENT_HEAD]: '/department/dashboard',
  [ROLE.MANAGER]: '/manager/dashboard',
  [ROLE.TECHNICIAN]: '/technician/dashboard',
  [ROLE.ADMIN]: '/admin/dashboard',
  [ROLE.SUPER_ADMIN]: '/super-admin/dashboard'
};

export const getRoleDashboardRoute = (role) =>
  ROLE_ROUTES[role] || '/employee/dashboard';

export const getIssueDetailsRoute = (role, issueId) => {
  const prefixes = {
    [ROLE.STUDENT]: '/student/issues',
    [ROLE.FACULTY]: '/faculty/issues',
    [ROLE.EMPLOYEE]: '/employee/issues',
    [ROLE.DEPARTMENT_HEAD]: '/department/issues',
    [ROLE.MANAGER]: '/manager/issues',
    [ROLE.TECHNICIAN]: '/technician/issues',
    [ROLE.ADMIN]: '/admin/issues',
    [ROLE.SUPER_ADMIN]: '/super-admin/issues'
  };
  return `${prefixes[role] || '/employee/issues'}/${issueId}`;
};

export const getIssuesListRoute = (role) => {
  const routes = {
    [ROLE.STUDENT]: '/student/my-issues',
    [ROLE.FACULTY]: '/faculty/my-issues',
    [ROLE.EMPLOYEE]: '/employee/my-issues',
    [ROLE.DEPARTMENT_HEAD]: '/department/issues',
    [ROLE.MANAGER]: '/manager/issues',
    [ROLE.TECHNICIAN]: '/technician/issues',
    [ROLE.ADMIN]: '/admin/issues',
    [ROLE.SUPER_ADMIN]: '/super-admin/issues'
  };
  return routes[role] || '/employee/my-issues';
};

export const getCreateIssueRoute = (role) => {
  const routes = {
    [ROLE.STUDENT]: '/student/create-issue',
    [ROLE.FACULTY]: '/faculty/create-issue',
    [ROLE.EMPLOYEE]: '/employee/create-issue'
  };
  return routes[role] || '/employee/create-issue';
};

// API endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password'
  },
  PUBLIC: {
    STATS: '/public/stats',
    CATEGORIES: '/public/categories',
    SETTINGS: '/public/settings'
  },
  ISSUES: {
    BASE: '/issues',
    SEARCH: '/issues/search',
    BY_ID: (id) => `/issues/${id}`,
    COMMENTS: (id) => `/issues/${id}/comments`,
    HISTORY: (id) => `/issues/${id}/history`,
    STATUS: (id) => `/issues/${id}/status`,
    PRIORITY: (id) => `/issues/${id}/priority`,
    ASSIGN: (id) => `/issues/${id}/assign`,
    RECOMMEND: (id) => `/issues/${id}/recommend`,
    ESCALATE: (id) => `/issues/${id}/escalate`,
    REVIEW: (id) => `/issues/${id}/review`,
    ASSIGNMENT_RESPONSE: (id) => `/issues/${id}/assignment-response`,
    RESOLVE: (id) => `/issues/${id}/resolve`,
    CONFIRM_RESOLUTION: (id) => `/issues/${id}/confirm-resolution`,
    REOPEN: (id) => `/issues/${id}/reopen`
  },
  CATEGORIES: {
    BASE: '/categories',
    BY_ID: (id) => `/categories/${id}`
  },
  DEPARTMENTS: {
    BASE: '/departments',
    BY_ID: (id) => `/departments/${id}`,
    TOGGLE_STATUS: (id) => `/departments/${id}/toggle-status`
  },
  BUILDINGS: {
    BASE: '/buildings',
    BY_ID: (id) => `/buildings/${id}`,
    TOGGLE_STATUS: (id) => `/buildings/${id}/toggle-status`
  },
  USERS: {
    BASE: '/users',
    BY_ID: (id) => `/users/${id}`,
    TECHNICIANS: '/users/technicians',
    UPDATE_ROLE: (id) => `/users/${id}/role`,
    TOGGLE_STATUS: (id) => `/users/${id}/toggle-status`,
    PROFILE_IMAGE: '/users/profile-image' // No user ID - uses authenticated user
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    BY_ID: (id) => `/notifications/${id}`,
    MARK_READ: (id) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/read-all',
    UNREAD_COUNT: '/notifications/unread/count'
  },
  DASHBOARD: {
    STATS: '/dashboard/employee',
    EMPLOYEE: '/dashboard/employee',
    MANAGER: '/dashboard/manager',
    DEPARTMENT: '/dashboard/department',
    SUPER_ADMIN: '/dashboard/super-admin',
    TECHNICIAN: '/dashboard/technician'
  },
  FILES: {
    UPLOAD: '/uploads/single',
    UPLOAD_MULTIPLE: '/uploads/multiple'
  },
  SLA_POLICIES: {
    BASE: '/sla-policies',
    BY_PRIORITY: (priority) => `/sla-policies/${priority}`,
    CHECK_NOW: '/sla-policies/check-now'
  },
  AUDIT_LOGS: {
    BASE: '/audit-logs'
  },
  SETTINGS: {
    BASE: '/settings'
  }
};

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 0,
  DEFAULT_SIZE: 10,
  SIZE_OPTIONS: [5, 10, 20, 50]
};

// File upload configuration
export const FILE_UPLOAD = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB in bytes
  MAX_FILES: 5,
  ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp', '.gif']
};

// SLA configuration (in hours)
export const SLA = {
  [PRIORITY.LOW]: 72,
  [PRIORITY.MEDIUM]: 48,
  [PRIORITY.HIGH]: 24,
  [PRIORITY.CRITICAL]: 4
};

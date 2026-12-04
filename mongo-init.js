// MongoDB initialization script
// This script runs when the MongoDB container is first created

db = db.getSiblingDB('issuehub');

// Create collections with validation matching Java domain models
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email', 'password', 'role'],
      properties: {
        name: {
          bsonType: 'string',
          description: 'must be a string and is required'
        },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
          description: 'must be a valid email and is required'
        },
        role: {
          enum: ['EMPLOYEE', 'MANAGER', 'TECHNICIAN', 'ADMIN', 'STUDENT', 'FACULTY', 'DEPARTMENT_HEAD', 'SUPER_ADMIN'],
          description: 'must be one of the supported user roles'
        }
      }
    }
  }
});

db.createCollection('issues');
db.createCollection('categories');
db.createCollection('notifications');
db.createCollection('comments');
db.createCollection('issue_history');

// Create indexes for better performance
db.users.createIndex({ 'email': 1 }, { unique: true });
db.users.createIndex({ 'employeeId': 1 }, { unique: true, sparse: true });
db.issues.createIndex({ 'issueId': 1 }, { unique: true });
db.issues.createIndex({ 'reportedBy': 1 });
db.issues.createIndex({ 'assignedTo': 1 });
db.issues.createIndex({ 'status': 1 });
db.issues.createIndex({ 'priority': 1 });
db.issues.createIndex({ 'categoryId': 1 });
db.issues.createIndex({ 'createdAt': -1 });
db.notifications.createIndex({ 'userId': 1 });
db.notifications.createIndex({ 'isRead': 1 });
db.comments.createIndex({ 'issueId': 1 });
db.issue_history.createIndex({ 'issueId': 1 });

print('Database initialization completed successfully!');

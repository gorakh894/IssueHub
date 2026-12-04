# IssueHub Backend

Spring Boot REST API for the IssueHub facility management platform.

## 🚀 Tech Stack

- **Java 21**
- **Spring Boot 3.2.x**
- **MongoDB** - NoSQL database
- **Spring Security + JWT** - Authentication & Authorization
- **Cloudinary** - File upload service
- **Maven** - Build tool

## 📋 Prerequisites

- Java 21 or higher
- Maven 3.6+ (or use included Maven wrapper)
- MongoDB 6.0+
- Cloudinary account (for file uploads)

## 🛠️ Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd backend
```

### 2. Configure Environment Variables

Create or update `.env` file:

```properties
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/issuehub
MONGODB_DATABASE=issuehub

# JWT Configuration
JWT_SECRET=your-secure-jwt-secret-key-min-256-bits
JWT_EXPIRATION=604800000

# Cloudinary Configuration (for image uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# CORS Configuration
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Server Port
SERVER_PORT=8080
```

### 3. Install Dependencies

```bash
./mvnw clean install
```

### 4. Run the Application

```bash
./mvnw spring-boot:run
```

The API will be available at: `http://localhost:8080`

## 📚 API Documentation

### Base URL
```
http://localhost:8080/api
```

### Public Endpoints (No Authentication)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/public/stats` - Get public statistics
- `GET /api/public/categories` - Get active categories

### Protected Endpoints
All other endpoints require JWT authentication.

**Headers:**
```
Authorization: Bearer <jwt-token>
```

### API Testing
Import `IssueHub_Postman_Collection.json` into Postman for complete API testing.

## 🏗️ Project Structure

```
backend/
├── src/
│   ├── main/
│   │   ├── java/com/issuehub/
│   │   │   ├── config/          # Configuration classes
│   │   │   ├── controller/      # REST controllers
│   │   │   ├── dto/             # Data Transfer Objects
│   │   │   ├── exception/       # Custom exceptions
│   │   │   ├── model/           # MongoDB entities
│   │   │   ├── repository/      # MongoDB repositories
│   │   │   ├── security/        # JWT & Security config
│   │   │   ├── service/         # Business logic
│   │   │   └── util/            # Utility classes
│   │   └── resources/
│   │       └── application.properties
│   └── test/                    # Unit tests
├── .mvn/                        # Maven wrapper
├── mvnw, mvnw.cmd              # Maven wrapper scripts
├── pom.xml                     # Maven dependencies
├── .env                        # Environment variables
├── Dockerfile                  # Docker configuration
└── README.md
```

## 🐳 Docker Deployment

### Build Image
```bash
docker build -t issuehub-backend .
```

### Run Container
```bash
docker run -p 8080:8080 --env-file .env issuehub-backend
```

### Using Docker Compose
```bash
# From project root
docker-compose up -d
```

## 🔧 Build for Production

```bash
./mvnw clean package -DskipTests
```

The JAR file will be created in `target/issuehub-0.0.1-SNAPSHOT.jar`

### Run Production Build
```bash
java -jar target/issuehub-0.0.1-SNAPSHOT.jar
```

## 🧪 Testing

### Run Tests
```bash
./mvnw test
```

### Run with Coverage
```bash
./mvnw clean test jacoco:report
```

## 🔐 Security

- JWT token-based authentication
- Password encryption using BCrypt
- Role-based authorization (EMPLOYEE, MANAGER, TECHNICIAN, ADMIN)
- CORS configured for specified origins only
- Environment variables for sensitive data

## 🌐 API Endpoints Overview

### Authentication
- POST `/api/auth/register` - Register
- POST `/api/auth/login` - Login
- GET `/api/auth/me` - Get current user

### Issues
- GET `/api/issues` - Get all issues (paginated)
- POST `/api/issues` - Create issue
- GET `/api/issues/{id}` - Get issue by ID
- PUT `/api/issues/{id}` - Update issue
- POST `/api/issues/{id}/assign` - Assign to technician
- PUT `/api/issues/{id}/status` - Update status
- GET `/api/issues/search` - Search issues

### Categories
- GET `/api/categories` - Get all categories
- POST `/api/categories` - Create category
- PUT `/api/categories/{id}` - Update category
- DELETE `/api/categories/{id}` - Delete category

### Users
- GET `/api/users` - Get all users
- GET `/api/users/technicians` - Get technicians
- PUT `/api/users/{id}` - Update user
- POST `/api/users/profile-image` - Upload profile image
- DELETE `/api/users/profile-image` - Delete profile image

### Dashboard
- GET `/api/dashboard/employee` - Employee stats
- GET `/api/dashboard/manager` - Manager stats
- GET `/api/dashboard/technician` - Technician stats

### Notifications
- GET `/api/notifications` - Get user notifications
- POST `/api/notifications/{id}/mark-read` - Mark as read
- POST `/api/notifications/mark-all-read` - Mark all as read

### File Upload
- POST `/api/files/upload` - Upload single file
- POST `/api/files/upload-multiple` - Upload multiple files

## 🔄 Database Migrations

Currently using MongoDB without formal migrations. Schema changes are handled through application code.

## 📊 Monitoring & Logging

- Application logs: `logs/` directory
- Spring Boot Actuator endpoints (if enabled)
- Console logging for development

## 🐛 Troubleshooting

### MongoDB Connection Issues
```
Error: MongoTimeoutException
```
**Solution:** Ensure MongoDB is running and connection string in `.env` is correct.

### JWT Secret Issues
```
Error: JWT signature verification failed
```
**Solution:** Ensure JWT_SECRET is properly set and is at least 256 bits.

### Cloudinary Errors
```
Error: cloud_name is disabled
```
**Solution:** Create a new Cloudinary account and update credentials in `.env`.

### Port Already in Use
```
Error: Port 8080 is already in use
```
**Solution:** Change SERVER_PORT in `.env` or stop the process using port 8080.

## 📝 License

This project is licensed under the MIT License.

## 👥 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For issues and questions, please open a GitHub issue or contact the development team.

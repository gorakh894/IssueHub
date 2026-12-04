# 🎯 IssueHub - Facility Management System

A modern, full-stack facility management and issue tracking platform built with Spring Boot and React.

![IssueHub Banner](https://via.placeholder.com/1200x300/4F46E5/FFFFFF?text=IssueHub+-+Facility+Management+System)

## 🌟 Features

### For Employees
- 📝 **Report Issues** - Quickly report facility issues with photos and descriptions
- 📊 **Track Progress** - Real-time status updates on reported issues
- 🔔 **Get Notified** - Instant notifications when issues are updated
- 📱 **User-Friendly Interface** - Clean, intuitive dashboard

### For Managers
- 👥 **Manage Team** - Oversee employees and technicians
- 📈 **Analytics Dashboard** - Comprehensive statistics and reports
- 🎯 **Assign Issues** - Efficiently assign tasks to technicians
- 🏷️ **Category Management** - Organize issues by categories
- 📊 **Generate Reports** - Detailed reports on issue resolution

### For Technicians
- 📋 **View Assignments** - See all assigned issues in one place
- ✅ **Update Status** - Mark progress and complete tasks
- 💬 **Add Comments** - Communicate updates and solutions
- 📊 **Performance Tracking** - Monitor your resolution metrics

## 🚀 Tech Stack

### Backend
- **Java 21** - Modern Java features
- **Spring Boot 3.2.x** - Enterprise-grade framework
- **MongoDB** - Flexible NoSQL database
- **Spring Security + JWT** - Secure authentication
- **Cloudinary** - Cloud-based file storage
- **Maven** - Dependency management

### Frontend
- **React 18** - Modern UI library
- **Vite** - Fast build tool
- **React Router** - Navigation
- **TailwindCSS** - Utility-first CSS
- **Axios** - HTTP client
- **Recharts** - Data visualization
- **React Hot Toast** - Notifications
- **Lucide React** - Beautiful icons

### DevOps
- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration
- **Nginx** - Production web server

## 📋 Prerequisites

- **Java 21+**
- **Node.js 18+**
- **MongoDB 6.0+**
- **Maven 3.6+**
- **Docker & Docker Compose** (optional, for containerized deployment)

## 🛠️ Quick Start

### Option 1: Local Development

#### 1. Clone the Repository
```bash
git clone <repository-url>
cd IssueHub_fixed
```

#### 2. Setup Backend
```bash
cd backend

# Configure environment variables
cp .env.example .env
# Edit .env with your MongoDB and Cloudinary credentials

# Install dependencies and run
./mvnw spring-boot:run
```

Backend will be available at: `http://localhost:8080`

#### 3. Setup Frontend
```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API URL

# Run development server
npm run dev
```

Frontend will be available at: `http://localhost:5173`

### Option 2: Docker Deployment

#### Development Environment
```bash
docker-compose -f docker-compose.dev.yml up -d
```

#### Production Environment
```bash
docker-compose -f docker-compose.prod.yml up -d
```

Access the application:
- **Frontend**: http://localhost
- **Backend API**: http://localhost:8080
- **MongoDB**: localhost:27017

## 📂 Project Structure

```
IssueHub_fixed/
├── backend/                    # Spring Boot backend
│   ├── src/
│   │   ├── main/java/com/issuehub/
│   │   │   ├── config/        # Configuration
│   │   │   ├── controller/    # REST APIs
│   │   │   ├── dto/           # Data Transfer Objects
│   │   │   ├── model/         # MongoDB models
│   │   │   ├── repository/    # Database layer
│   │   │   ├── security/      # JWT & Auth
│   │   │   └── service/       # Business logic
│   │   └── resources/
│   ├── pom.xml
│   ├── Dockerfile
│   └── README.md
│
├── frontend/                   # React frontend
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   ├── pages/             # Page components
│   │   │   ├── auth/          # Login, Register
│   │   │   ├── employee/      # Employee pages
│   │   │   ├── manager/       # Manager pages
│   │   │   ├── technician/    # Technician pages
│   │   │   └── common/        # Shared pages
│   │   ├── services/          # API services
│   │   ├── context/           # React context
│   │   └── utils/             # Utilities
│   ├── package.json
│   ├── Dockerfile
│   └── README.md
│
├── docker-compose.yml          # Docker orchestration
├── docker-compose.dev.yml      # Development config
├── docker-compose.prod.yml     # Production config
└── README.md                   # This file
```

## 🔐 Default Credentials

After initial setup, you can create users with different roles:

### Employee
- Email: `employee@example.com`
- Password: `password123`
- Role: EMPLOYEE

### Manager
- Email: `manager@example.com`
- Password: `password123`
- Role: MANAGER

### Technician
- Email: `technician@example.com`
- Password: `password123`
- Role: TECHNICIAN

**⚠️ Change these credentials in production!**

## 📚 API Documentation

### Base URL
```
http://localhost:8080/api
```

### Public Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/public/stats` - Public statistics
- `GET /api/public/categories` - Active categories

### Authentication
Include JWT token in headers:
```
Authorization: Bearer <your-jwt-token>
```

### Postman Collection
Import `backend/IssueHub_Postman_Collection.json` for complete API testing.

For detailed API documentation, see [Backend README](backend/README.md).

## 🐳 Docker Commands

### Build Images
```bash
docker-compose build
```

### Start Services
```bash
docker-compose up -d
```

### View Logs
```bash
docker-compose logs -f
```

### Stop Services
```bash
docker-compose down
```

### Clean Up (Remove volumes)
```bash
docker-compose down -v
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
./mvnw test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 🚀 Deployment

### Backend Deployment

#### Build JAR
```bash
cd backend
./mvnw clean package -DskipTests
```

#### Run JAR
```bash
java -jar target/issuehub-0.0.1-SNAPSHOT.jar
```

### Frontend Deployment

#### Build for Production
```bash
cd frontend
npm run build
```

The optimized files will be in `dist/` folder.

#### Deploy to Nginx
```bash
cp -r dist/* /var/www/html/
```

### Cloud Deployment

#### Heroku
```bash
heroku create issuehub-backend
git subtree push --prefix backend heroku main
```

#### Render
- Connect your GitHub repository
- Select backend/ folder for backend service
- Select frontend/ folder for frontend service

#### AWS / Azure / Google Cloud
Use Docker images for easy deployment to any cloud platform.

## 🔧 Configuration

### Backend Environment Variables
```properties
MONGODB_URI=mongodb://localhost:27017/issuehub
MONGODB_DATABASE=issuehub
JWT_SECRET=your-secret-key
JWT_EXPIRATION=604800000
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CORS_ALLOWED_ORIGINS=http://localhost:5173
SERVER_PORT=8080
```

### Frontend Environment Variables
```properties
VITE_API_BASE_URL=http://localhost:8080
```

## 📊 Features Overview

| Feature | Employee | Technician | Manager | Admin |
|---------|----------|------------|---------|-------|
| Report Issues | ✅ | ✅ | ✅ | ✅ |
| View Own Issues | ✅ | ✅ | ✅ | ✅ |
| View All Issues | ❌ | ✅ | ✅ | ✅ |
| Assign Issues | ❌ | ❌ | ✅ | ✅ |
| Update Status | ❌ | ✅ | ✅ | ✅ |
| Manage Categories | ❌ | ❌ | ✅ | ✅ |
| Manage Users | ❌ | ❌ | ✅ | ✅ |
| View Reports | ❌ | ✅ | ✅ | ✅ |
| Analytics Dashboard | ❌ | ✅ | ✅ | ✅ |

## 🐛 Troubleshooting

### MongoDB Connection Issues
```bash
# Check MongoDB is running
mongosh

# Update connection string in backend/.env
MONGODB_URI=mongodb://localhost:27017/issuehub
```

### Port Conflicts
```bash
# Backend port (8080)
netstat -ano | findstr :8080

# Frontend port (5173)
netstat -ano | findstr :5173
```

### CORS Issues
Update `CORS_ALLOWED_ORIGINS` in backend/.env:
```
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

### Cloudinary Errors
- Verify credentials in backend/.env
- Create a free account at https://cloudinary.com
- Update CLOUDINARY_* environment variables

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Contributors

- **Your Name** - Initial work

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 Support

For support, email support@issuehub.com or open an issue on GitHub.

## 🙏 Acknowledgments

- Spring Boot team for the amazing framework
- React team for the powerful UI library
- MongoDB for the flexible database
- All open-source contributors

---

**Built with ❤️ by the IssueHub Team**

⭐ Star this repository if you find it helpful!
"# IssueHub" 

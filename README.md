
# TerraSync – Environmental Project Management System

TerraSync is a full-stack environmental project management application designed to monitor, manage, and track sustainability initiatives.

The platform helps organizations manage environmental projects across different categories, monitor project progress, visualize environmental performance through interactive dashboards, and maintain progress history.

## Features

### 1. Authentication and Authorization
- User registration and login.
- JWT-based authentication.
- Password hashing.
- Role-based access control.
- Admin, Project Manager, and Viewer roles.

### 2. Dashboard
- Total projects overview.
- Active and completed project statistics.
- Project category analytics.
- Project status distribution.
- Monthly progress activity.
- Project progress visualization.
- Recent projects overview.

### 3. Project Management
- Create new environmental projects.
- View all projects.
- Edit existing projects.
- Delete projects.
- Search projects.
- Filter by category and status.
- Track project targets and achieved values.
- Assign projects to users.

### 4. Progress Tracking
- Record project progress updates.
- Monitor target versus achieved values.
- Calculate project completion percentage.
- View project progress history.
- Track previous and updated values.
- Record update remarks and timestamps.

### 5. User Roles

| Role | Permissions |
|---|---|
| Admin | Manage all projects and users according to application permissions |
| Project Manager | Create projects and manage assigned projects |
| Viewer | View projects and dashboard information |

### 6. User Interface
- Responsive dashboard.
- Modern environmental theme.
- Interactive charts.
- Project cards and status indicators.
- Responsive layouts for desktop, tablet, and mobile.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- Recharts
- Lucide React

### Backend
- Node.js
- Express.js
- REST API
- JWT Authentication
- bcryptjs

### Database
- PostgreSQL

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Postman

## Project Structure

```text
terrasync/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── package.json
│   └── server.js
│
├── .gitignore
└── README.md
```

## Environmental Project Categories

TerraSync supports environmental initiatives such as:

- Tree Plantation
- Water Conservation
- Waste Management
- Renewable Energy

Each project contains information such as project name, category, location, assigned user, target value, achieved value, unit, budget, start date, end date, status, and description.

## Installation and Setup

### Prerequisites

Install the following:

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd terrasync
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
```

### 3. Install Backend Dependencies

Open another terminal:

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the server directory.

Configure the variables according to your backend implementation:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=terrasync_db
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password
JWT_SECRET=your_secure_random_secret
```

Create a `.env` file inside the client directory if your frontend uses an API URL variable:

```env
VITE_API_URL=http://localhost:5000/api
```

Never upload actual passwords, JWT secrets, or private environment variables to GitHub.

### 5. Configure PostgreSQL

1. Open PostgreSQL.
2. Create the database configured in your backend environment.
3. Execute your project's database schema or SQL initialization scripts.
4. Verify the database connection.

### 6. Start the Backend

```bash
cd server
npm run dev
```

Use the start script defined in your server package.json if it differs.

### 7. Start the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Open the local Vite URL displayed in the terminal, usually:

http://localhost:5173

## Security

- Passwords are hashed before storage.
- JWT authentication protects private routes.
- Role-based authorization restricts user actions.
- Environment variables are used for sensitive configuration.
- Backend authorization is responsible for enforcing permissions.

## Future Enhancements

- Advanced environmental impact analytics.
- Exportable project reports.
- Project document and image uploads.
- Email notifications.
- Geographic project visualization.
- Automated progress reports.
- Deployment to a cloud hosting platform.

## Project Purpose

TerraSync aims to simplify environmental project monitoring and management by providing a centralized platform for tracking sustainability initiatives, project progress, and environmental performance.

---

**TerraSync – Track Progress. Measure Impact. Build a Greener Future.**

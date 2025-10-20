# Store Ratings Management System

A full-stack web application for managing store ratings with role-based access control. Built with React.js frontend and Node.js/Express.js backend.

## Features

### System Administrator
- Dashboard with statistics (total users, stores, ratings)
- Add new users (admin, normal users, store owners)
- View and manage all users with filtering and sorting
- View and manage all stores with ratings
- View detailed user information including store ratings for owners

### Normal Users
- Sign up and login to the platform
- Browse all registered stores
- Search stores by name and address
- Submit ratings (1-5 stars) for stores
- View and modify their submitted ratings
- Update password

### Store Owners
- View dashboard with store statistics
- See average rating and total ratings
- View list of users who rated their store
- View rating distribution and analytics
- Update password

## Tech Stack

### Backend
- **Node.js** with Express.js
- **SQLite** database
- **JWT** authentication
- **bcryptjs** for password hashing
- **express-validator** for input validation

### Frontend
- **React.js** with hooks
- **Material-UI** for components
- **React Router** for navigation
- **Axios** for API calls
- **React Rating** for star ratings

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd store-ratings-system
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Start the application**
   ```bash
   npm start
   ```

   This will start both backend (port 5000) and frontend (port 3000) concurrently.

### Manual Setup (Alternative)

If you prefer to run backend and frontend separately:

1. **Backend Setup**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm start
   ```

## Database Schema

### Users Table
- `id`: Primary key
- `name`: User's full name (20-60 characters)
- `email`: Unique email address
- `password`: Hashed password (8-16 chars, 1 uppercase, 1 special char)
- `address`: Optional address (max 400 characters)
- `role`: User role (admin, user, owner)
- `created_at`: Timestamp

### Stores Table
- `id`: Primary key
- `name`: Store name (20-60 characters)
- `email`: Unique store email
- `address`: Store address (max 400 characters)
- `owner_id`: Foreign key to Users table
- `created_at`: Timestamp

### Ratings Table
- `id`: Primary key
- `user_id`: Foreign key to Users table
- `store_id`: Foreign key to Stores table
- `rating`: Rating value (1-5)
- `created_at`: Timestamp
- `updated_at`: Timestamp
- Unique constraint on (user_id, store_id)

## API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `PATCH /api/auth/update-password` - Update password

### Admin Routes
- `GET /api/admin/dashboard` - Get statistics
- `GET /api/admin/users` - List users with filters
- `POST /api/admin/users` - Add new user
- `GET /api/admin/users/:id` - Get user details
- `GET /api/admin/stores` - List stores with ratings
- `POST /api/admin/stores` - Add new store

### User Routes
- `GET /api/user/stores` - List stores with user ratings
- `POST /api/user/ratings` - Submit rating
- `PATCH /api/user/ratings/:storeId` - Update rating
- `GET /api/user/ratings` - Get user's ratings

### Owner Routes
- `GET /api/owner/dashboard` - Get store statistics and raters
- `GET /api/owner/analytics` - Get rating analytics

## Form Validations

### Name
- Minimum: 20 characters
- Maximum: 60 characters
- Alphanumeric characters only

### Email
- Standard email format validation
- Must be unique

### Password
- Length: 8-16 characters
- Must contain at least one uppercase letter
- Must contain at least one special character (!@#$%^&*)

### Address
- Maximum: 400 characters
- Optional field

## Default Admin Account

A default admin account is created automatically:
- **Email**: admin@store-ratings.com
- **Password**: Admin@123

## Usage

1. **Access the application**: http://localhost:3000
2. **Login as admin** using the default credentials
3. **Add stores and users** through the admin dashboard
4. **Test different user roles** by creating users with different roles
5. **Submit ratings** as a normal user
6. **View analytics** as a store owner

## Project Structure

```
store-ratings-system/
├── backend/
│   ├── database/
│   │   └── init.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── validation.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── admin.js
│   │   ├── user.js
│   │   └── owner.js
│   ├── config.env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   ├── utils/
│   │   └── App.js
│   └── package.json
├── package.json
└── README.md
```

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Input validation on both frontend and backend
- SQL injection prevention with parameterized queries
- CORS configuration
- Role-based access control

## Development

### Backend Development
```bash
cd backend
npm run dev
```

### Frontend Development
```bash
cd frontend
npm start
```

### Building for Production
```bash
npm run build
```

## Testing

The application includes comprehensive form validation and error handling. Test the following scenarios:

1. **User Registration**: Try invalid inputs to test validation
2. **Login**: Test with wrong credentials
3. **Rating Submission**: Test rating updates and new submissions
4. **Role-based Access**: Test different user roles
5. **Search and Filtering**: Test search functionality

## Deployment

For production deployment:

1. Set environment variables in `backend/config.env`
2. Change JWT_SECRET to a secure random string
3. Build the frontend: `npm run build`
4. Serve the built files with a web server
5. Run the backend with PM2 or similar process manager

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the ISC License.

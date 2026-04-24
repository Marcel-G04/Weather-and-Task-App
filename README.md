# Weather and Task App

A progressive web app for weather tracking and task management built with Node.js and Express.

## Features

- Weather tracking via WeatherAPI integration
- User authentication and task management
- Form validation (email, password, username)
- Progressive Web App (PWA) with offline support
- Service Worker for caching
- Responsive design

## Prerequisites

- Node.js >= 14.0.0
- npm or yarn
- WeatherAPI key (free at https://www.weatherapi.com/)

## Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/weather-and-task-app.git
cd weather-and-task-app
```

2. Install dependencies:
```bash
npm install
```

3. **Configure Environment Variables:**
   - Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   - Open `.env` file and add your WeatherAPI key (get it free at https://www.weatherapi.com/):
   ```bash
   WEATHER_API_KEY=your_actual_api_key
   PORT=3000
   ```
```bash
npm start
```

5. Open your browser and navigate to:
```
http://localhost:3000/pogoda
```

## Project Structure

```
weather-and-task-app/
├── server.js          # Express server & API
├── package.json       # Dependencies
├── LICENSE            # MIT License
├── README.md          # This file
├── .env.example       # Environment template
├── .gitignore         # Git ignore rules
├── public/
│   ├── index.html     # Main HTML
│   ├── style.css      # Styles
│   ├── app.js         # App logic
│   ├── weather.js     # Weather API
│   ├── tasks.js       # Task management
│   ├── validation.js  # Form validation
│   ├── manifest.json  # PWA config
│   └── sw.js          # Service Worker
└── data.json          # User data (auto-generated)
```

## API Endpoints

### Weather
- `GET /api/weather?city=CityName` - Get current weather for a city

### Tasks
- `GET /api/tasks?token=userToken` - Get user's tasks
- `POST /api/tasks?token=userToken` - Create a new task
- `DELETE /api/tasks/:id?token=userToken` - Delete a task
- `PUT /api/tasks/:id?token=userToken` - Update a task

### Authentication
- `POST /api/login` - Login/register user
- `POST /api/logout` - Logout user

## Technologies Used

- **Backend:** Node.js, Express.js
- **Frontend:** HTML5, CSS3, JavaScript
- **APIs:** WeatherAPI
- **PWA:** Service Workers, Web Manifest

## Notes

⚠️ This is an educational project. For production:
- Add password hashing (bcrypt)
- Use JWT for authentication
- Switch to a real database (MongoDB, PostgreSQL)
- Enable HTTPS
- Add input validation and rate limiting

## License

MIT © 2026 Marcel Górski

## Author

[Marcel Górski](https://github.com/yourusername)

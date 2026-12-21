# Smart Student Companion

A React Native student app built with Expo SDK 54. It helps students plan study time, track assignments and review weekly progress.

## Features

- Email and password sign-up with Firebase email verification required before login, plus Firestore notes
- Weekly study timetable, daily study goals and exam countdowns
- Assignment deadlines, priority levels, completion tracking and optional local deadline reminders
- Performance dashboard with logged study hours, assignment completion, academic progress and weekly productivity
- Profile settings and persistent light/dark appearance preferences

Planner, assignment and study-session data is saved locally per signed-in account on each device. Notes are stored in Firestore.

## Tech Stack

| Technology | Version |
| --- | --- |
| React Native | 0.81.5 |
| Expo | ~54.0.0 |
| React | 19.1.0 |
| Firebase JS SDK | ^10.12.0 |
| React Navigation | 6.x |
| AsyncStorage | 2.2.0 |
| Expo Notifications | ~0.32.17 |

## Project Structure

```
SmartStudentCompanion/
├── App.js
├── index.js
├── app.json
├── package.json
└── src/
    ├── components/
    ├── navigation/AppNavigator.js
    ├── screens/
    │   ├── HomeScreen.js
    │   ├── PlannerScreen.js
    │   ├── AssignmentScreen.js
    │   ├── DashboardScreen.js
    │   ├── NotesScreen.js
    │   ├── SettingsScreen.js
    │   ├── ProfileSettingsScreen.js
    │   └── AppearanceSettingsScreen.js
    ├── services/
    │   ├── firebase.js
    │   ├── notifications.js
    │   └── studentData.js
    └── utils/
        ├── ThemeContext.js
        └── validation.js
```

## Getting Started

```bash
npm install
npx expo start
```

For the web preview, run `npm run web`. Local operating-system assignment notifications are supported on Android and iOS after permission is granted. On web, upcoming deadlines appear in the Assignments screen.

## License

This project was developed as a React Native Mobile App Development lab project.

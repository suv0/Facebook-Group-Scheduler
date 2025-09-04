# Facebook Group Scheduler

A comprehensive React application for managing and scheduling Facebook group posts.

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Setup Instructions

### 1. Facebook App Configuration

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app
3. Add **Facebook Login** product
4. Add **Groups API** permissions
5. Configure Valid OAuth Redirect URIs: `http://localhost:3000/auth/callback`

### 2. Environment Variables

Copy `.env.example` to `.env` and update:

```bash
cp .env.example .env
```

Update your Facebook App ID in `.env`:
```
REACT_APP_FACEBOOK_APP_ID=your_actual_app_id_here
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Development Server

```bash
npm start
```

## Features

- Facebook OAuth login
- Group management with categorization
- Content library with media upload
- Smart post scheduling
- Real-time dashboard analytics

## Technology Stack

- React 18 with TypeScript
- Material-UI for components
- React Router for navigation
- Axios for API calls
- React Dropzone for file uploads

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.\
You will also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can’t go back!**

If you aren’t satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you’re on your own.

You don’t have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn’t feel obligated to use this feature. However we understand that this tool wouldn’t be useful if you couldn’t customize it when you are ready for it.

## Learn More

- [React documentation](https://reactjs.org/)
- [Material-UI documentation](https://mui.com/)
- [Facebook Graph API](https://developers.facebook.com/docs/graph-api/)
- [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started)

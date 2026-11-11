// The app's entry point ("main" in package.json).
// The background location task has to be defined every time the JavaScript starts, also when Android
// starts it without any screen just to deliver locations (e.g. after the system closed the app during
// a recording). Route files are loaded only when the router shows them, which doesn't happen then,
// and a task that isn't defined gets unregistered by expo-task-manager, stopping the recording.
import './src/features/tracking/locationTask';
import 'expo-router/entry';

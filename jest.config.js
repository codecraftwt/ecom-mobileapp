module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-native-async-storage/async-storage|react-native-safe-area-context|react-native-svg|react-native-razorpay|lucide-react-native|zustand)/)',
  ],
};

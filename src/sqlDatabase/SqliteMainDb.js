import SQLite from 'react-native-sqlite-storage';

// Enable debugging for SQLite
SQLite.DEBUG(true);

// Optionally enable Promises (uncomment if needed for async handling)
// SQLite.enablePromise(true);

// Function to open the database
const openDatabase = () => {
  try {
    const db = SQLite.openDatabase(
      {
        name: '9packapp.db',
        location: 'default', // Use 'nosync' for temporary storage
      },
      () => {
        console.log('Database opened successfully');
      },
      (error) => {
        console.error('Error opening database:', error);
      }
    );
    return db;
  } catch (error) {
    console.error('Failed to open database:', error);
    throw error;
  }
};

// Initialize the database
const db = openDatabase();

export default db;

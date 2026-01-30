import 'dotenv/config';
import pool from '../src/lib/db';

async function addRoleColumn() {
  const connection = await pool.getConnection();
  try {
    console.log('Adding role column to users table...');

    // Check if column exists
    const [columns]: any = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role'
    `, [process.env.DB_NAME]);

    if (columns.length > 0) {
      console.log('Column "role" already exists.');
    } else {
      await connection.query(`
        ALTER TABLE users 
        ADD COLUMN role VARCHAR(20) DEFAULT 'user' AFTER email
      `);
      console.log('Column "role" added successfully.');
    }

    // Update existing users to have 'user' role if null (though default handles new ones)
    await connection.query(`UPDATE users SET role = 'user' WHERE role IS NULL`);
    
    console.log('Migration complete.');
  } catch (error) {
    console.error('Error adding role column:', error);
    process.exit(1);
  } finally {
    connection.release();
    process.exit(0);
  }
}

addRoleColumn();


import 'dotenv/config';
import pool from '../src/lib/db';

async function checkData() {
  const connection = await pool.getConnection();
  try {
    console.log('Checking Users Table Structure...');
    const [columns]: any = await connection.query('SHOW COLUMNS FROM users');
    console.log('Columns:', columns.map((c: any) => c.Field).join(', '));

    console.log('Checking Users Data (First 5)...');
    const [users]: any = await connection.query('SELECT id, name, email, role FROM users LIMIT 5');
    console.log(users);

    if (users.length > 0) {
        console.log('Updating first user to admin for testing...');
        await connection.query('UPDATE users SET role = "admin" WHERE id = ?', [users[0].id]);
        console.log(`User ${users[0].email} is now an admin.`);
    } else {
        console.log('No users found in database.');
    }

  } catch (error) {
    console.error('Error checking data:', error);
  } finally {
    connection.release();
    process.exit(0);
  }
}

checkData();

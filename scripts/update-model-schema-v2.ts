import 'dotenv/config';
import pool from '../src/lib/db';

async function updateModelSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Updating database schema for models table (error_handling)...');

    try {
      await connection.query(`
        ALTER TABLE models 
        ADD COLUMN error_handling JSON AFTER config
      `);
      console.log('Added error_handling column to models table.');
    } catch (e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('Column error_handling already exists in models table.');
      } else {
        console.error('Error altering models table:', e);
      }
    }

    console.log('Schema update complete.');
  } catch (error) {
    console.error('Error updating schema:', error);
    process.exit(1);
  } finally {
    connection.release();
    process.exit(0);
  }
}

updateModelSchema();

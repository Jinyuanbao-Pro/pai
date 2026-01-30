import 'dotenv/config';
import pool from '../src/lib/db';

async function updateModelSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Updating database schema for models table (is_enabled)...');

    try {
      await connection.query(`
        ALTER TABLE models 
        ADD COLUMN is_enabled TINYINT(1) DEFAULT 1 AFTER points
      `);
      console.log('Added is_enabled column to models table.');
    } catch (e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('Column is_enabled already exists in models table.');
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

import 'dotenv/config';
import pool from '../src/lib/db';

async function updateModelSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Updating database schema for models table...');

    try {
      await connection.query(`
        ALTER TABLE models 
        ADD COLUMN type ENUM('text', 'image', 'video') DEFAULT 'text' AFTER provider,
        ADD COLUMN config JSON AFTER api_key
      `);
      console.log('Added type and config columns to models table.');
    } catch (e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('Columns type/config already exist in models table.');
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

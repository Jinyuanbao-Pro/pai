import 'dotenv/config';
import pool from '../src/lib/db';

async function updateModelPointsSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Updating database schema for models table (points)...');

    try {
      await connection.query(`
        ALTER TABLE models 
        ADD COLUMN points INT DEFAULT 0 AFTER error_handling
      `);
      console.log('Added points column to models table.');
    } catch (e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('Column points already exists in models table.');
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

updateModelPointsSchema();

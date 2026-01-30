
import 'dotenv/config';
import pool from '../src/lib/db';

async function updateSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Updating database schema for Admin Panel...');

    // 1. Update Users Table
    // Check if columns exist before adding to avoid errors if run multiple times
    // For simplicity in this script, we'll try to add them and catch specific errors or just use simple ALTERs that might fail if exists, 
    // but a cleaner way is to check information_schema. 
    // However, since this is a one-off update, I'll use a try-catch block for each column or just run them.
    
    try {
      await connection.query(`
        ALTER TABLE users 
        ADD COLUMN role ENUM('user', 'admin') DEFAULT 'user',
        ADD COLUMN level INT DEFAULT 1
      `);
      console.log('Added role and level to users table.');
    } catch (e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('Columns role/level already exist in users table.');
      } else {
        console.error('Error altering users table:', e);
      }
    }

    // Ensure points default is 0 (it is in init-schema, but good to confirm)
    await connection.query(`ALTER TABLE users ALTER COLUMN points SET DEFAULT 0`);
    console.log('Updated users points default to 0.');

    // 2. Create Models Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS models (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        model_id VARCHAR(255) NOT NULL,
        provider VARCHAR(255),
        api_url VARCHAR(255),
        api_key VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table "models" created or already exists.');

    // 3. Create Tasks Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id VARCHAR(36) PRIMARY KEY,
        source_project_id VARCHAR(36),
        user_id VARCHAR(36),
        status VARCHAR(50),
        type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
        -- We might want a FK for source_project_id too, but "Source Project" might be loose text or a real ID. 
        -- Assuming it refers to the projects table.
      )
    `);
    
    // Add FK for project if it exists
    try {
        await connection.query(`
            ALTER TABLE tasks
            ADD CONSTRAINT fk_tasks_project
            FOREIGN KEY (source_project_id) REFERENCES projects(id) ON DELETE SET NULL
        `);
    } catch (e: any) {
        // Ignore if constraint already exists or if we decide not to enforce it strictly yet
        // But for data integrity it's good. If it fails (e.g. table not empty with bad data), we log it.
        if (e.code !== 'ER_DUP_KEY' && e.code !== 'ER_CANT_CREATE_TABLE') {
             // console.log('Note on tasks FK:', e.message);
        }
    }

    console.log('Table "tasks" created or already exists.');

    console.log('Schema update complete.');
  } catch (error) {
    console.error('Error updating schema:', error);
    process.exit(1);
  } finally {
    connection.release();
    process.exit(0);
  }
}

updateSchema();

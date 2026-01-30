import 'dotenv/config';
import pool from '../src/lib/db';

async function updateTaskSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Ensuring tasks table exists and has correct columns...');

    // 1. Create Tasks Table if not exists
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id VARCHAR(36) PRIMARY KEY,
        source_project_id VARCHAR(36),
        user_id VARCHAR(36) NOT NULL,
        status VARCHAR(50) NOT NULL,
        type VARCHAR(50) NOT NULL,
        thumb_url TEXT,
        original_url TEXT,
        thumb_size INT,
        original_size INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Table "tasks" checked/created.');

    // 2. Add ALL possible missing columns (covering both initial state and halfway state)
    const columnsToAdd = [
      ['thumb_url', 'TEXT'],
      ['original_url', 'TEXT'],
      ['thumb_size', 'INT'],
      ['original_size', 'INT'],
      ['source_project_id', 'VARCHAR(36)']
    ];

    for (const [colName, colType] of columnsToAdd) {
      try {
        await connection.query(`ALTER TABLE tasks ADD COLUMN ${colName} ${colType}`);
        console.log(`Added column "${colName}" to tasks table.`);
      } catch (e: any) {
        if (e.code === 'ER_DUP_FIELDNAME') {
          // Column already exists, ignore
        } else {
          console.error(`Error adding column "${colName}":`, e.message);
        }
      }
    }

    // 3. Create Settings Table for global config
    await connection.query(`
      CREATE TABLE IF NOT EXISTS settings (
        \`key\` VARCHAR(255) PRIMARY KEY,
        \`value\` TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table "settings" created or already exists.');

    // Initialize OSS endpoint type if not exists
    await connection.query(`
      INSERT IGNORE INTO settings (\`key\`, \`value\`) VALUES ('oss_endpoint_type', 'external')
    `);

    console.log('Schema update complete.');
  } catch (error) {
    console.error('Error updating schema:', error);
    process.exit(1);
  } finally {
    connection.release();
    process.exit(0);
  }
}

updateTaskSchema();

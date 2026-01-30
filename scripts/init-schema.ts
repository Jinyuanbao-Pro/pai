
import 'dotenv/config';
import pool from '../src/lib/db';

async function initSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Initializing database schema...');

    // Drop tables in reverse order of dependencies
    await connection.query('DROP TABLE IF EXISTS edges');
    await connection.query('DROP TABLE IF EXISTS nodes');
    await connection.query('DROP TABLE IF EXISTS canvases');
    await connection.query('DROP TABLE IF EXISTS projects');
    await connection.query('DROP TABLE IF EXISTS users');
    await connection.query('DROP TABLE IF EXISTS documents'); // Collaboration server table

    console.log('Old tables dropped.');

    // 1. Users Table
    await connection.query(`
      CREATE TABLE users (
        id VARCHAR(36) PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        role VARCHAR(20) DEFAULT 'user',
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        avatar VARCHAR(255),
        points INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table "users" created.');

    // 2. Projects Table
    await connection.query(`
      CREATE TABLE projects (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        owner_id VARCHAR(36) NOT NULL,
        collaborators JSON, -- Array of user IDs
        script_info JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Table "projects" created.');

    // 3. Canvases Table
    await connection.query(`
      CREATE TABLE canvases (
        id VARCHAR(36) PRIMARY KEY,
        project_id VARCHAR(36) NOT NULL,
        name VARCHAR(255),
        settings JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);
    console.log('Table "canvases" created.');

    // 4. Nodes Table
    await connection.query(`
      CREATE TABLE nodes (
        id VARCHAR(36) PRIMARY KEY,
        canvas_id VARCHAR(36) NOT NULL,
        type VARCHAR(50) NOT NULL,
        position_x FLOAT NOT NULL,
        position_y FLOAT NOT NULL,
        prompt TEXT,
        image_url TEXT,
        script_info JSON,
        options JSON,
        properties JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (canvas_id) REFERENCES canvases(id) ON DELETE CASCADE
      )
    `);
    console.log('Table "nodes" created.');

    // 5. Edges Table
    await connection.query(`
      CREATE TABLE edges (
        id VARCHAR(36) PRIMARY KEY,
        canvas_id VARCHAR(36) NOT NULL,
        source_node_id VARCHAR(36) NOT NULL,
        target_node_id VARCHAR(36) NOT NULL,
        label VARCHAR(255),
        properties JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (canvas_id) REFERENCES canvases(id) ON DELETE CASCADE
      )
    `);
    console.log('Table "edges" created.');

    // 6. Documents Table (for Hocuspocus)
    await connection.query(`
      CREATE TABLE documents (
        name VARCHAR(255) PRIMARY KEY,
        data LONGBLOB NOT NULL
      )
    `);
    console.log('Table "documents" created.');

    console.log('Schema initialization complete.');
  } catch (error) {
    console.error('Error initializing schema:', error);
    process.exit(1);
  } finally {
    connection.release();
    process.exit(0);
  }
}

initSchema();

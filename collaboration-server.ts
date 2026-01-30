
import 'dotenv/config';
import { Server } from '@hocuspocus/server';
import { Database } from '@hocuspocus/extension-database';
import pool from './src/lib/db';
import { jwtVerify } from 'jose';

const secretKey = 'secret-key-change-me-in-production';
const key = new TextEncoder().encode(secretKey);

// Ensure the database table exists
const initDB = async () => {
  try {
    const connection = await pool.getConnection();
    try {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS documents (
          name VARCHAR(255) PRIMARY KEY,
          data LONGBLOB NOT NULL
        )
      `);
      console.log('Database table "documents" verified/created.');
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }
};

initDB().then(() => {
  const server = new Server({
    port: 1234,
    // @ts-ignore
    onStoreDocument: async ({ documentName, document }) => {
      try {
        console.log(`Syncing document ${documentName} to relational tables...`);
        
        // Check if it's a project-level document (project ID) or canvas-level (canvas ID)
        // For simplicity, we assume documentName is either projectId or canvasId
        // But wait, our structure is:
        // Project Page -> connects to room = projectId (for script & canvas list)
        // Canvas Component -> connects to room = canvasId (for nodes & edges)
        
        // Let's try to determine type by checking DB or naming convention?
        // Or just try to update both tables and see what sticks?
        // Better: Check if it exists in projects table first.
        
        const [projects]: any = await pool.query('SELECT id FROM projects WHERE id = ?', [documentName]);
        const isProject = projects.length > 0;

        if (isProject) {
            // Sync Project Level Data (Script, Canvas List)
            const yScript = document.getText('script');
            const scriptContent = yScript.toString();
            
            await pool.query('UPDATE projects SET script_info = ? WHERE id = ?', [JSON.stringify({ content: scriptContent }), documentName]);
            
            const yCanvases = document.getArray('canvases');
            const canvasesList = yCanvases.toArray();
            
            if (canvasesList.length > 0) {
                 const values = canvasesList.map((c: any) => [c.id, documentName, c.name]);
                 await pool.query(
                     'INSERT INTO canvases (id, project_id, name) VALUES ? ON DUPLICATE KEY UPDATE name = VALUES(name)', 
                     [values]
                 );
            }
            console.log(`Synced Project ${documentName}: Script length ${scriptContent.length}, Canvases ${canvasesList.length}`);
        } else {
            // Assume it's a Canvas
            // Sync Canvas Level Data (Nodes, Edges)
            const connection = await pool.getConnection();
            try {
                await connection.beginTransaction();

                // Sync Nodes
                const nodesMap = document.getMap('nodes');
                const nodes = Array.from(nodesMap.values());
                
                await connection.query('DELETE FROM nodes WHERE canvas_id = ?', [documentName]);
                await connection.query('DELETE FROM edges WHERE canvas_id = ?', [documentName]);

                if (nodes.length > 0) {
                    const nodeValues = nodes.map((node: any) => [
                    node.id,
                    documentName,
                    node.type || 'default',
                    node.position?.x || 0,
                    node.position?.y || 0,
                    node.data?.prompt || null,
                    node.data?.image_url || null,
                    JSON.stringify(node.script_info || null),
                    JSON.stringify(node.options || null),
                    JSON.stringify(node.data || {})
                    ]);
                    
                    await connection.query(
                    `INSERT INTO nodes (id, canvas_id, type, position_x, position_y, prompt, image_url, script_info, options, properties) VALUES ?`,
                    [nodeValues]
                    );
                }

                // Sync Edges
                const edgesMap = document.getMap('edges');
                const edges = Array.from(edgesMap.values());
                
                if (edges.length > 0) {
                    const edgeValues = edges.map((edge: any) => [
                    edge.id,
                    documentName,
                    edge.source,
                    edge.target,
                    edge.label || null,
                    JSON.stringify(edge)
                    ]);
                    
                    await connection.query(
                    `INSERT INTO edges (id, canvas_id, source_node_id, target_node_id, label, properties) VALUES ?`,
                    [edgeValues]
                    );
                }

                await connection.commit();
                console.log(`Synced Canvas ${documentName}: ${nodes.length} nodes, ${edges.length} edges`);
            } catch (err) {
                await connection.rollback();
                console.error('Transaction error during sync:', err);
            } finally {
                connection.release();
            }
        }
      } catch (e) {
        console.error('Error in onStore sync:', e);
      }
    },
    extensions: [
      new Database({
        fetch: async ({ documentName }) => {
          try {
            const [rows] = await pool.query('SELECT data FROM documents WHERE name = ?', [documentName]);
            // @ts-ignore
            const row = rows[0];
            if (row && row.data) {
              return row.data;
            }
          } catch (e) {
            console.error('Error fetching document:', e);
          }
          return null;
        },
        store: async ({ documentName, state }) => {
          try {
            await pool.query(
              'INSERT INTO documents (name, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = ?',
              [documentName, state, state]
            );
          } catch (e) {
            console.error('Error storing document:', e);
          }
        },
      }),
    ],
  });

  server.listen().then(() => {
    console.log('Collaboration server is listening on port 1234');
  });
});

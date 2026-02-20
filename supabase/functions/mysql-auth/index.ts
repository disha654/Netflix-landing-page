import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function getConnection() {
  const mysql = await import("npm:mysql2@3.11.0/promise");
  
  const connection = await mysql.createConnection({
    host: Deno.env.get('MYSQL_HOST'),
    port: parseInt(Deno.env.get('MYSQL_PORT') || '25347'),
    user: Deno.env.get('MYSQL_USER'),
    password: Deno.env.get('MYSQL_PASSWORD'),
    database: Deno.env.get('MYSQL_DATABASE'),
    ssl: { rejectUnauthorized: true },
  });
  
  return connection;
}

async function ensureTable(connection: any) {
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL UNIQUE DEFAULT (UUID()),
      username VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let connection;
  try {
    const { action, username, password, phone } = await req.json();
    connection = await getConnection();
    await ensureTable(connection);

    if (action === 'register') {
      if (!username || !password || !phone) {
        return new Response(JSON.stringify({ success: false, error: 'All fields are required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Check if username exists
      const [existing] = await connection.execute(
        'SELECT id FROM users WHERE username = ?',
        [username]
      );

      if ((existing as any[]).length > 0) {
        return new Response(JSON.stringify({ success: false, error: 'Username already exists' }), {
          status: 409,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const hashedPassword = await hashPassword(password);
      await connection.execute(
        'INSERT INTO users (username, password, phone) VALUES (?, ?, ?)',
        [username, hashedPassword, phone]
      );

      return new Response(JSON.stringify({ success: true, message: 'Registration successful' }), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'login') {
      if (!username || !password) {
        return new Response(JSON.stringify({ success: false, error: 'Username and password are required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const hashedPassword = await hashPassword(password);
      const [rows] = await connection.execute(
        'SELECT user_id, username FROM users WHERE username = ? AND password = ?',
        [username, hashedPassword]
      );

      if ((rows as any[]).length === 0) {
        return new Response(JSON.stringify({ success: false, error: 'Invalid username or password' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const user = (rows as any[])[0];
      return new Response(JSON.stringify({ success: true, user: { user_id: user.user_id, username: user.username } }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: false, error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Auth error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } finally {
    if (connection) {
      await connection.end();
    }
  }
});

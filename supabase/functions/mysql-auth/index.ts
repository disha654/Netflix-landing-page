import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Client } from "https://deno.land/x/mysql@v2.12.1/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function escapeSQL(val: string): string {
  return val.replace(/[\0\x08\x09\x1a\n\r"'\\\%]/g, (char) => {
    switch (char) {
      case "\0": return "\\0";
      case "\x08": return "\\b";
      case "\x09": return "\\t";
      case "\x1a": return "\\z";
      case "\n": return "\\n";
      case "\r": return "\\r";
      case "\"":
      case "'":
      case "\\":
      case "%":
        return "\\" + char;
      default: return char;
    }
  });
}

async function getClient() {
  const client = await new Client().connect({
    hostname: Deno.env.get('MYSQL_HOST')!,
    port: parseInt(Deno.env.get('MYSQL_PORT') || '25347'),
    username: Deno.env.get('MYSQL_USER')!,
    password: Deno.env.get('MYSQL_PASSWORD')!,
    db: Deno.env.get('MYSQL_DATABASE')!,
  });
  return client;
}

async function ensureTable(client: Client) {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      username VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let client: Client | null = null;
  try {
    const { action, username, password, phone } = await req.json();
    
    client = await getClient();
    await ensureTable(client);

    if (action === 'register') {
      if (!username || !password || !phone) {
        return new Response(JSON.stringify({ success: false, error: 'All fields are required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const safeUsername = escapeSQL(username);
      const existing = await client.execute(
        `SELECT id FROM users WHERE username = '${safeUsername}'`
      );

      if (existing.rows && existing.rows.length > 0) {
        return new Response(JSON.stringify({ success: false, error: 'Username already exists' }), {
          status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const hashedPassword = await hashPassword(password);
      const userId = crypto.randomUUID();
      const safePhone = escapeSQL(phone);
      await client.execute(
        `INSERT INTO users (user_id, username, password, phone) VALUES ('${escapeSQL(userId)}', '${safeUsername}', '${escapeSQL(hashedPassword)}', '${safePhone}')`
      );

      return new Response(JSON.stringify({ success: true, message: 'Registration successful' }), {
        status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'login') {
      if (!username || !password) {
        return new Response(JSON.stringify({ success: false, error: 'Username and password required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const hashedPassword = await hashPassword(password);
      const safeUsername = escapeSQL(username);
      const safeHash = escapeSQL(hashedPassword);
      const result = await client.execute(
        `SELECT user_id, username FROM users WHERE username = '${safeUsername}' AND password = '${safeHash}'`
      );

      if (!result.rows || result.rows.length === 0) {
        return new Response(JSON.stringify({ success: false, error: 'Invalid username or password' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const user = result.rows[0] as Record<string, unknown>;
      return new Response(JSON.stringify({ success: true, user: { user_id: user.user_id, username: user.username } }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: false, error: 'Invalid action' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Auth error:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } finally {
    if (client) {
      try { await client.close(); } catch (_) {}
    }
  }
});

import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface Body {
  email?: string;
  password?: string;
  fullName?: string;
  role?: string;
  extra?: Record<string, unknown>;
  profileId?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Use the caller's JWT to identify them and verify their role
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: callerData } = await callerClient.auth.getUser();
    const callerId = callerData?.user?.id;
    if (!callerId) {
      return json({ error: "Unauthorized" }, 401);
    }

    // Service-role client for privileged operations
    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is a super_admin
    const { data: callerProfile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", callerId)
      .maybeSingle();
    if (callerProfile?.role !== "super_admin") {
      return json({ error: "Only super admins can manage user accounts" }, 403);
    }

    const body: Body = await req.json();

    // --- CREATE ---
    if (req.method === "POST") {
      const { email, password, fullName, role } = body;
      if (!email || !password || !fullName || !role) {
        return json({ error: "email, password, fullName, and role are required" }, 400);
      }
      if (!["teacher", "student", "parent"].includes(role)) {
        return json({ error: "Can only create teacher, student, or parent accounts" }, 400);
      }

      // Create the auth user (email confirmation off)
      const { data: authData, error: authErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName, role },
      });
      if (authErr) {
        return json({ error: authErr.message }, 400);
      }
      const userId = authData.user.id;

      // Upsert the profile row
      const { error: profileErr } = await admin.from("profiles").upsert({
        id: userId,
        email,
        role,
        full_name: fullName,
      });
      if (profileErr) {
        return json({ error: profileErr.message }, 400);
      }

      return json({ userId, email, role, fullName }, 200);
    }

    // --- DELETE ---
    if (req.method === "DELETE") {
      const { profileId } = body;
      if (!profileId) {
        return json({ error: "profileId is required" }, 400);
      }
      // Delete the auth user (cascades to profile via FK)
      const { error: delErr } = await admin.auth.admin.deleteUser(profileId);
      if (delErr) {
        return json({ error: delErr.message }, 400);
      }
      return json({ success: true }, 200);
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (err) {
    return json({ error: err.message || "Internal server error" }, 500);
  }
});

function json(data: unknown, status: number) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

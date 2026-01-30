import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    const adminEmail = 'naveenbharatprism@gmail.com'
    const adminPassword = 'Ceomahima26'

    // Check if user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers()
    const existingUser = existingUsers?.users?.find(u => u.email === adminEmail)

    if (existingUser) {
      // Update password for existing user
      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        existingUser.id,
        { password: adminPassword }
      )
      
      if (updateError) {
        throw updateError
      }

      // Ensure admin role exists
      await supabaseAdmin.from('user_roles').upsert({
        user_id: existingUser.id,
        role: 'admin'
      }, { onConflict: 'user_id,role' })

      // Update profile
      await supabaseAdmin.from('profiles').upsert({
        id: existingUser.id,
        email: adminEmail,
        full_name: 'Admin',
        role: 'admin'
      }, { onConflict: 'id' })

      return new Response(
        JSON.stringify({ success: true, message: 'Admin password updated', userId: existingUser.id }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create new admin user
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true
    })

    if (createError) {
      throw createError
    }

    // Add admin role
    await supabaseAdmin.from('user_roles').insert({
      user_id: newUser.user.id,
      role: 'admin'
    })

    // Create profile
    await supabaseAdmin.from('profiles').upsert({
      id: newUser.user.id,
      email: adminEmail,
      full_name: 'Admin',
      role: 'admin'
    }, { onConflict: 'id' })

    return new Response(
      JSON.stringify({ success: true, message: 'Admin user created', userId: newUser.user.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: unknown) {
    console.error('Error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const META_APP_ID = Deno.env.get('META_APP_ID');
const META_APP_SECRET = Deno.env.get('META_APP_SECRET');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// Helper to save Instagram connection to database
async function saveInstagramConnection(
  artistId: string,
  instagramAccountId: string,
  instagramUsername: string,
  accessToken: string,
  expiresAt: string
) {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data: existingSource } = await supabase
    .from('politician_sources')
    .select('id')
    .eq('politician_id', artistId)
    .eq('platform', 'instagram')
    .maybeSingle();

  if (existingSource) {
    const { error: updateError } = await supabase
      .from('politician_sources')
      .update({
        instagram_user_id: instagramAccountId,
        instagram_username: instagramUsername,
        url: `https://instagram.com/${instagramUsername}`,
        access_token: accessToken,
        token_expires_at: expiresAt
      })
      .eq('id', existingSource.id);

    if (updateError) {
      console.error('Error updating source:', updateError);
      throw new Error('Failed to update Instagram source');
    }
  } else {
    const { error: insertError } = await supabase
      .from('politician_sources')
      .insert({
        politician_id: artistId,
        platform: 'instagram',
        instagram_user_id: instagramAccountId,
        instagram_username: instagramUsername,
        url: `https://instagram.com/${instagramUsername}`,
        access_token: accessToken,
        token_expires_at: expiresAt
      });

    if (insertError) {
      console.error('Error inserting source:', insertError);
      throw new Error('Failed to save Instagram source');
    }
  }

  console.log('Instagram source saved successfully');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, code, redirectUri, artistId, forcePageId, forceInstagramUserId } = await req.json();
    
    console.log('Instagram auth request:', { 
      action, 
      artistId, 
      hasCode: !!code,
      forcePageId: forcePageId || null,
      forceInstagramUserId: forceInstagramUserId || null
    });

    if (!META_APP_ID || !META_APP_SECRET) {
      throw new Error('Meta App credentials not configured');
    }

    // Acción: Generar URL de autorización
    if (action === 'get_auth_url') {
      const scopes = [
        'public_profile',
        'instagram_basic',
        'instagram_manage_insights',
        'instagram_manage_comments',
        'pages_show_list',
        'pages_read_engagement',
        'business_management'
      ].join(',');

      const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
        `client_id=${META_APP_ID}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&scope=${encodeURIComponent(scopes)}` +
        `&response_type=code` +
        `&auth_type=rerequest` +
        `&state=${artistId}`;

      console.log('Generated auth URL for artist:', artistId);

      return new Response(
        JSON.stringify({ authUrl }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Acción: Intercambiar code por access_token
    if (action === 'exchange_code') {
      if (!code || !redirectUri || !artistId) {
        throw new Error('Missing required parameters: code, redirectUri, or artistId');
      }

      // Step 1: Exchange code for short-lived token
      console.log('Exchanging code for short-lived token...');
      const tokenUrl = `https://graph.facebook.com/v18.0/oauth/access_token?` +
        `client_id=${META_APP_ID}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&client_secret=${META_APP_SECRET}` +
        `&code=${code}`;

      const tokenResponse = await fetch(tokenUrl);
      const tokenData = await tokenResponse.json();

      if (tokenData.error) {
        console.error('Token exchange error:', tokenData.error);
        throw new Error(tokenData.error.message || 'Failed to exchange code for token');
      }

      const shortLivedToken = tokenData.access_token;
      console.log('Got short-lived token');

      // Step 2: Exchange short-lived token for long-lived token
      console.log('Exchanging for long-lived token...');
      const longLivedUrl = `https://graph.facebook.com/v18.0/oauth/access_token?` +
        `grant_type=fb_exchange_token` +
        `&client_id=${META_APP_ID}` +
        `&client_secret=${META_APP_SECRET}` +
        `&fb_exchange_token=${shortLivedToken}`;

      const longLivedResponse = await fetch(longLivedUrl);
      const longLivedData = await longLivedResponse.json();

      if (longLivedData.error) {
        console.error('Long-lived token error:', longLivedData.error);
        throw new Error(longLivedData.error.message || 'Failed to get long-lived token');
      }

      const accessToken = longLivedData.access_token;
      const expiresIn = longLivedData.expires_in || 5184000; // Default 60 days
      const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

      console.log('Got long-lived token, expires in:', expiresIn, 'seconds');

      // === FORCE ID MODE: Skip automatic discovery if user provided IDs ===
      if (forceInstagramUserId) {
        console.log('=== FORCE MODE: Using provided Instagram User ID ===');
        console.log('forceInstagramUserId:', forceInstagramUserId);
        
        // Validate the IG ID by fetching its info
        const igValidateUrl = `https://graph.facebook.com/v18.0/${forceInstagramUserId}?fields=id,username&access_token=${accessToken}`;
        const igValidateResponse = await fetch(igValidateUrl);
        const igValidateData = await igValidateResponse.json();
        
        console.log('Force IG validation response:', JSON.stringify(igValidateData));
        
        if (igValidateData.error) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: `No se pudo validar el Instagram ID proporcionado: ${igValidateData.error.message}`,
              diagnostic: {
                forceInstagramUserId,
                error: {
                  message: igValidateData.error.message,
                  code: igValidateData.error.code,
                  type: igValidateData.error.type,
                  fbtrace_id: igValidateData.error.fbtrace_id
                }
              }
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        const instagramUsername = igValidateData.username || `ig_${forceInstagramUserId}`;
        console.log('Force mode: validated IG username:', instagramUsername);
        
        await saveInstagramConnection(artistId, forceInstagramUserId, instagramUsername, accessToken, expiresAt);
        
        return new Response(
          JSON.stringify({ 
            success: true,
            instagramAccountId: forceInstagramUserId,
            username: instagramUsername,
            method: 'force_instagram_id',
            access_token: accessToken
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (forcePageId) {
        console.log('=== FORCE MODE: Using provided Page ID ===');
        console.log('forcePageId:', forcePageId);
        
        // Try to get Instagram account from the page
        const pageIgUrl = `https://graph.facebook.com/v18.0/${forcePageId}?fields=id,name,instagram_business_account{id,username},connected_instagram_account{id,username}&access_token=${accessToken}`;
        const pageIgResponse = await fetch(pageIgUrl);
        const pageIgData = await pageIgResponse.json();
        
        console.log('Force Page IG lookup response:', JSON.stringify(pageIgData));
        
        if (pageIgData.error) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: `No se pudo acceder a la página: ${pageIgData.error.message}`,
              diagnostic: {
                forcePageId,
                error: {
                  message: pageIgData.error.message,
                  code: pageIgData.error.code,
                  type: pageIgData.error.type,
                  fbtrace_id: pageIgData.error.fbtrace_id
                }
              }
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        const igAccount = pageIgData.instagram_business_account || pageIgData.connected_instagram_account;
        
        if (!igAccount) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: `La página ${pageIgData.name || forcePageId} no tiene una cuenta de Instagram Business vinculada.`,
              diagnostic: {
                forcePageId,
                pageName: pageIgData.name,
                hasInstagramBusiness: !!pageIgData.instagram_business_account,
                hasConnectedInstagram: !!pageIgData.connected_instagram_account
              }
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        const instagramAccountId = igAccount.id;
        const instagramUsername = igAccount.username || `ig_${instagramAccountId}`;
        console.log('Force mode: found IG from page:', instagramUsername);
        
        await saveInstagramConnection(artistId, instagramAccountId, instagramUsername, accessToken, expiresAt);
        
        return new Response(
          JSON.stringify({ 
            success: true,
            instagramAccountId,
            username: instagramUsername,
            method: 'force_page_id',
            access_token: accessToken
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // === AUTOMATIC DISCOVERY MODE ===
      console.log('=== AUTOMATIC DISCOVERY MODE ===');

      // Diagnostic calls
      console.log('Running diagnostics...');
      const meUrl = `https://graph.facebook.com/v18.0/me?fields=id,name&access_token=${accessToken}`;
      const meResponse = await fetch(meUrl);
      const meData = await meResponse.json();
      console.log('Diagnostic /me:', { id: meData.id, name: meData.name, error: meData.error?.message });

      const permissionsUrl = `https://graph.facebook.com/v18.0/me/permissions?access_token=${accessToken}`;
      const permissionsResponse = await fetch(permissionsUrl);
      const permissionsData = await permissionsResponse.json();
      const grantedPermissions = permissionsData.data?.filter((p: any) => p.status === 'granted').map((p: any) => p.permission) || [];
      console.log('Diagnostic /me/permissions - granted:', grantedPermissions);

      const debugTokenUrl = `https://graph.facebook.com/v18.0/debug_token?input_token=${accessToken}&access_token=${META_APP_ID}|${META_APP_SECRET}`;
      const debugTokenResponse = await fetch(debugTokenUrl);
      const debugTokenData = await debugTokenResponse.json();
      console.log('Diagnostic /debug_token:', { 
        app_id: debugTokenData.data?.app_id,
        user_id: debugTokenData.data?.user_id,
        is_valid: debugTokenData.data?.is_valid,
        scopes: debugTokenData.data?.scopes,
        granular_scopes: debugTokenData.data?.granular_scopes,
        error: debugTokenData.data?.error?.message 
      });

      // === PRIMARY METHOD: Use granular_scopes to discover pages ===
      const granularScopes = debugTokenData.data?.granular_scopes || [];
      console.log('Granular scopes found:', JSON.stringify(granularScopes));

      // Find pages_show_list scope which contains the authorized page IDs
      const pagesShowListScope = granularScopes.find((s: any) => s.scope === 'pages_show_list');
      const pageIdsFromGranular: string[] = pagesShowListScope?.target_ids || [];
      console.log('Page IDs from granular_scopes (pages_show_list):', JSON.stringify(pageIdsFromGranular));

      // Also check instagram_basic and instagram_manage_insights for direct IG IDs
      const instagramBasicScope = granularScopes.find((s: any) => s.scope === 'instagram_basic');
      const igIdsFromGranular: string[] = instagramBasicScope?.target_ids || [];
      console.log('IG IDs from granular_scopes (instagram_basic):', JSON.stringify(igIdsFromGranular));

      // Track attempts for diagnostics
      let directIgAccount: { id: string; username: string; pageToken?: string } | null = null;
      const attempts: {
        granularPages: any[];
        granularPagesError?: { message: string; code?: number; type?: string; fbtrace_id?: string };
        meAccounts: any[];
        meAccountsError?: { message: string; code?: number; type?: string; fbtrace_id?: string };
        ownedPages: any[];
        ownedPagesError?: { message: string; code?: number; type?: string; fbtrace_id?: string };
        igBusinessAccounts: any[];
        igBusinessAccountsError?: { message: string; code?: number; type?: string; fbtrace_id?: string };
        clientPages: any[];
        clientPagesError?: { message: string; code?: number; type?: string; fbtrace_id?: string };
      } = {
        granularPages: [],
        meAccounts: [],
        ownedPages: [],
        igBusinessAccounts: [],
        clientPages: []
      };

      // === TRY GRANULAR SCOPES FIRST (most reliable for New Pages Experience) ===
      if (pageIdsFromGranular.length > 0) {
        console.log('=== Using granular_scopes page IDs for discovery ===');
        
        for (const pageId of pageIdsFromGranular) {
          console.log(`Introspecting page from granular_scopes: ${pageId}`);
          
          const pageUrl = `https://graph.facebook.com/v18.0/${pageId}?fields=id,name,access_token,instagram_business_account{id,username},connected_instagram_account{id,username}&access_token=${accessToken}`;
          const pageResponse = await fetch(pageUrl);
          const pageData = await pageResponse.json();
          
          if (pageData.error) {
            console.log(`Error introspecting page ${pageId}:`, pageData.error);
            attempts.granularPagesError = {
              message: pageData.error.message,
              code: pageData.error.code,
              type: pageData.error.type,
              fbtrace_id: pageData.error.fbtrace_id
            };
            continue;
          }
          
          const pageInfo = {
            id: pageData.id,
            name: pageData.name,
            hasInstagramBusiness: !!pageData.instagram_business_account,
            hasConnectedInstagram: !!pageData.connected_instagram_account,
            instagramBusinessId: pageData.instagram_business_account?.id,
            instagramBusinessUsername: pageData.instagram_business_account?.username,
            connectedInstagramId: pageData.connected_instagram_account?.id,
            connectedInstagramUsername: pageData.connected_instagram_account?.username
          };
          console.log('Page introspection result:', JSON.stringify(pageInfo));
          attempts.granularPages.push(pageInfo);
          
          // Check for Instagram Business Account
          const igAccount = pageData.instagram_business_account || pageData.connected_instagram_account;
          if (igAccount) {
            const instagramAccountId = igAccount.id;
            const instagramUsername = igAccount.username || `ig_${instagramAccountId}`;
            
            console.log(`SUCCESS: Found Instagram from granular page ${pageData.name}: @${instagramUsername} (${instagramAccountId})`);
            
            await saveInstagramConnection(artistId, instagramAccountId, instagramUsername, accessToken, expiresAt);
            
            return new Response(
              JSON.stringify({ 
                success: true,
                instagramAccountId,
                username: instagramUsername,
                method: 'granular_scopes_page',
                access_token: accessToken
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }
        
        console.log('Granular pages checked, no Instagram found. Continuing with fallbacks...');
      }

      // === TRY DIRECT IG IDs FROM GRANULAR SCOPES ===
      if (igIdsFromGranular.length > 0 && !directIgAccount) {
        console.log('=== Trying direct IG IDs from granular_scopes ===');
        
        for (const igId of igIdsFromGranular) {
          console.log(`Validating IG ID from granular_scopes: ${igId}`);
          
          const igUrl = `https://graph.facebook.com/v18.0/${igId}?fields=id,username&access_token=${accessToken}`;
          const igResponse = await fetch(igUrl);
          const igData = await igResponse.json();
          
          if (igData.error) {
            console.log(`Error validating IG ID ${igId}:`, igData.error);
            continue;
          }
          
          if (igData.id) {
            const instagramAccountId = igData.id;
            const instagramUsername = igData.username || `ig_${instagramAccountId}`;
            
            console.log(`SUCCESS: Found Instagram from granular IG ID: @${instagramUsername} (${instagramAccountId})`);
            
            await saveInstagramConnection(artistId, instagramAccountId, instagramUsername, accessToken, expiresAt);
            
            return new Response(
              JSON.stringify({ 
                success: true,
                instagramAccountId,
                username: instagramUsername,
                method: 'granular_scopes_ig_id',
                access_token: accessToken
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }
      }

      // === FALLBACK: Traditional /me/accounts method ===
      console.log('=== Fallback: Trying /me/accounts ===');
      const pagesUrl = `https://graph.facebook.com/v18.0/me/accounts?access_token=${accessToken}&fields=id,name,access_token,instagram_business_account{id,username},connected_instagram_account{id,username}`;
      const pagesResponse = await fetch(pagesUrl);
      let pagesData = await pagesResponse.json();

      const sanitizedPages = pagesData.data?.map((p: any) => ({ 
        id: p.id, 
        name: p.name, 
        hasInstagramBusiness: !!p.instagram_business_account,
        hasConnectedInstagram: !!p.connected_instagram_account
      }));
      console.log('Pages found via me/accounts:', JSON.stringify(sanitizedPages));
      attempts.meAccounts = sanitizedPages || [];

      if (pagesData.error) {
        console.error('Pages API error:', pagesData.error);
        attempts.meAccountsError = {
          message: pagesData.error.message,
          code: pagesData.error.code,
          type: pagesData.error.type,
          fbtrace_id: pagesData.error.fbtrace_id
        };
      }

      // Check Business Accounts for additional fallbacks
      console.log('Checking Business accounts...');
      const businessUrl = `https://graph.facebook.com/v18.0/me/businesses?access_token=${accessToken}`;
      const businessResponse = await fetch(businessUrl);
      const businessData = await businessResponse.json();
      const businesses = businessData.data?.map((b: any) => ({ id: b.id, name: b.name })) || [];
      console.log('Diagnostic /me/businesses:', JSON.stringify(businesses));

      // Fallback: If me/accounts is empty but we have businesses, try ALL businesses
      if ((!pagesData.data || pagesData.data.length === 0) && businesses.length > 0) {
        console.log('me/accounts empty, trying via Business ID fallback for ALL businesses...');
        
        for (const business of businesses) {
          const businessId = business.id;
          console.log(`Trying owned_pages for business: ${business.name} (${businessId})`);
          
          const businessPagesUrl = `https://graph.facebook.com/v18.0/${businessId}/owned_pages?access_token=${accessToken}&fields=id,name,access_token,instagram_business_account{id,username},connected_instagram_account{id,username}`;
          const businessPagesResponse = await fetch(businessPagesUrl);
          const businessPagesData = await businessPagesResponse.json();
          
          if (businessPagesData.error) {
            console.log(`Error for business ${businessId} owned_pages:`, businessPagesData.error);
            attempts.ownedPagesError = {
              message: businessPagesData.error.message,
              code: businessPagesData.error.code,
              type: businessPagesData.error.type,
              fbtrace_id: businessPagesData.error.fbtrace_id
            };
            continue;
          }
          
          const sanitizedBusinessPages = businessPagesData.data?.map((p: any) => ({ 
            id: p.id, 
            name: p.name, 
            hasInstagramBusiness: !!p.instagram_business_account,
            hasConnectedInstagram: !!p.connected_instagram_account
          }));
          console.log('Pages found via Business owned_pages:', JSON.stringify(sanitizedBusinessPages));
          attempts.ownedPages = [...attempts.ownedPages, ...(sanitizedBusinessPages || [])];
          
          if (businessPagesData.data?.length > 0) {
            pagesData = businessPagesData;
            break;
          }
        }
      }

      // Fallback: Try client_pages for ALL businesses
      if ((!pagesData.data || pagesData.data.length === 0) && businesses.length > 0) {
        console.log('Still no pages, trying client_pages for ALL businesses...');
        
        for (const business of businesses) {
          const businessId = business.id;
          console.log(`Trying client_pages for business: ${business.name} (${businessId})`);
          
          const clientPagesUrl = `https://graph.facebook.com/v18.0/${businessId}/client_pages?access_token=${accessToken}&fields=id,name,access_token,instagram_business_account{id,username},connected_instagram_account{id,username}`;
          const clientPagesResponse = await fetch(clientPagesUrl);
          const clientPagesData = await clientPagesResponse.json();
          
          if (clientPagesData.error) {
            console.log(`Error for business ${businessId} client_pages:`, clientPagesData.error);
            attempts.clientPagesError = {
              message: clientPagesData.error.message,
              code: clientPagesData.error.code,
              type: clientPagesData.error.type,
              fbtrace_id: clientPagesData.error.fbtrace_id
            };
            continue;
          }
          
          const sanitizedClientPages = clientPagesData.data?.map((p: any) => ({ 
            id: p.id, 
            name: p.name, 
            hasInstagramBusiness: !!p.instagram_business_account,
            hasConnectedInstagram: !!p.connected_instagram_account
          }));
          console.log('Client pages found:', JSON.stringify(sanitizedClientPages || []));
          attempts.clientPages = [...attempts.clientPages, ...(sanitizedClientPages || [])];
          
          if (clientPagesData.data?.length > 0) {
            pagesData = clientPagesData;
            break;
          }
        }
      }

      // Check if we found pages with Instagram
      if (pagesData.data && pagesData.data.length > 0) {
        // Find page with Instagram business account
        let pageWithInstagram = pagesData.data.find((page: any) => page.instagram_business_account);
        let instagramAccountId: string;
        
        if (pageWithInstagram && pageWithInstagram.instagram_business_account) {
          instagramAccountId = pageWithInstagram.instagram_business_account.id;
          const instagramUsername = pageWithInstagram.instagram_business_account.username || `ig_${instagramAccountId}`;
          console.log('Found Instagram Business Account:', instagramAccountId, 'on page:', pageWithInstagram.name);
          
          await saveInstagramConnection(artistId, instagramAccountId, instagramUsername, accessToken, expiresAt);
          
          return new Response(
            JSON.stringify({ 
              success: true,
              instagramAccountId,
              username: instagramUsername,
              method: 'me_accounts',
              access_token: accessToken
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        } else {
          pageWithInstagram = pagesData.data.find((page: any) => page.connected_instagram_account);
          if (pageWithInstagram && pageWithInstagram.connected_instagram_account) {
            instagramAccountId = pageWithInstagram.connected_instagram_account.id;
            const instagramUsername = pageWithInstagram.connected_instagram_account.username || `ig_${instagramAccountId}`;
            console.log('Found Connected Instagram Account (fallback):', instagramAccountId, 'on page:', pageWithInstagram.name);
            
            await saveInstagramConnection(artistId, instagramAccountId, instagramUsername, accessToken, expiresAt);
            
            return new Response(
              JSON.stringify({ 
                success: true,
                instagramAccountId,
                username: instagramUsername,
                method: 'me_accounts_connected',
                access_token: accessToken
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }
        
        // Pages found but none with Instagram
        const pageNames = pagesData.data.map((p: any) => p.name).join(', ');
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Encontramos tus páginas de Facebook (${pageNames}) pero ninguna tiene una cuenta de Instagram Business conectada. Ve a la configuración de tu página de Facebook y conecta tu cuenta de Instagram Business.`,
            diagnostic: {
              userId: meData.id,
              userName: meData.name,
              pagesFound: sanitizedPages,
              granularScopes: granularScopes.map((s: any) => ({ scope: s.scope, target_ids: s.target_ids })),
              attempts
            }
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // No pages found at all
      const diagnosticInfo = {
        userId: meData.id,
        userName: meData.name,
        grantedPermissions,
        hasPageShowList: grantedPermissions.includes('pages_show_list'),
        hasPagesReadEngagement: grantedPermissions.includes('pages_read_engagement'),
        hasBusinessManagement: grantedPermissions.includes('business_management'),
        businessesFound: businesses.length,
        businessId: businesses[0]?.id,
        granularScopes: granularScopes.map((s: any) => ({ scope: s.scope, target_ids: s.target_ids })),
        pageIdsFromGranular,
        igIdsFromGranular,
        attempts,
        manualConnectionAvailable: true
      };
      console.error('No pages found after all methods. Diagnostic info:', JSON.stringify(diagnosticInfo));
      
      let errorMessage = 'No se encontró ninguna cuenta de Instagram Business vinculada. ';
      errorMessage += 'Esto puede ocurrir si: ';
      errorMessage += '1) Tu Instagram no está conectado a una Página de Facebook. ';
      errorMessage += '2) Tu Instagram no es una cuenta Profesional (Business/Creator). ';
      errorMessage += '3) No tienes permisos de administrador en la Página. ';
      errorMessage += '4) La app necesita ser revocada y reconectada.';
      
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: errorMessage,
          diagnostic: diagnosticInfo
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Acción: Verificar conexión existente
    if (action === 'check_connection') {
      if (!artistId) {
        throw new Error('Missing artistId');
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

      const { data: source, error } = await supabase
        .from('politician_sources')
        .select('id, instagram_user_id, instagram_username, url, token_expires_at')
        .eq('politician_id', artistId)
        .eq('platform', 'instagram')
        .maybeSingle();

      if (error) {
        console.error('Error checking connection:', error);
        throw new Error('Failed to check Instagram connection');
      }

      if (!source || !source.instagram_user_id) {
        return new Response(
          JSON.stringify({ connected: false }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const isExpired = source.token_expires_at 
        ? new Date(source.token_expires_at) < new Date()
        : false;

      const username = source.instagram_username || source.url?.replace('https://instagram.com/', '') || null;

      return new Response(
        JSON.stringify({ 
          connected: !isExpired,
          instagramAccountId: source.instagram_user_id,
          username,
          tokenExpired: isExpired
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Acción: Desconectar cuenta
    if (action === 'disconnect') {
      if (!artistId) {
        throw new Error('Missing artistId');
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

      const { error } = await supabase
        .from('politician_sources')
        .update({
          instagram_user_id: null,
          instagram_username: null,
          access_token: null,
          token_expires_at: null
        })
        .eq('politician_id', artistId)
        .eq('platform', 'instagram');

      if (error) {
        console.error('Error disconnecting:', error);
        throw new Error('Failed to disconnect Instagram');
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    throw new Error(`Unknown action: ${action}`);

  } catch (error) {
    console.error('Error in instagram-auth:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Error desconocido' 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
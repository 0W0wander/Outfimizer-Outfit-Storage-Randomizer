// Background Service Worker
// Handles outfit application with body colors and scales

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Background received:', request.action);
    
    handleAction(request)
        .then(result => sendResponse({ success: true, ...result }))
        .catch(error => sendResponse({ success: false, error: error.message }));
    
    return true;
});

async function handleAction(request) {
    switch (request.action) {
        case 'getAuthenticatedUserId':
            return { userId: await getAuthenticatedUserId() };
        case 'getUserOutfits':
            return { outfits: await getUserOutfits(request.userId) };
        case 'getOutfitDetails':
            return { details: await getOutfitDetails(request.outfitId) };
        case 'applyOutfit':
            return { result: await applyOutfit(request.outfitId) };
        case 'randomizeOutfit':
            return { result: await randomizeOutfit() };
        default:
            throw new Error('Unknown action: ' + request.action);
    }
}

async function getCsrfToken() {
    const response = await fetch('https://auth.roblox.com/v2/logout', {
        method: 'POST',
        credentials: 'include'
    });
    return response.headers.get('x-csrf-token');
}

async function getAuthenticatedUserId() {
    const response = await fetch('https://users.roblox.com/v1/users/authenticated', {
        method: 'GET',
        credentials: 'include'
    });
    if (!response.ok) throw new Error('Failed to get authenticated user');
    return (await response.json()).id;
}

async function getUserOutfits(userId) {
    const url = `https://avatar.roblox.com/v2/avatar/users/${userId}/outfits?itemsPerPage=50&isEditable=true&outfitType=Avatar`;
    const response = await fetch(url, { method: 'GET', credentials: 'include' });
    if (!response.ok) throw new Error('Failed to get outfits');
    return (await response.json()).data || [];
}

async function getOutfitDetails(outfitId) {
    // Try v3 first, fall back to v1
    let response = await fetch(`https://avatar.roblox.com/v3/outfits/${outfitId}/details`, {
        method: 'GET',
        credentials: 'include'
    });
    
    if (!response.ok) {
        response = await fetch(`https://avatar.roblox.com/v1/outfits/${outfitId}/details`, {
            method: 'GET',
            credentials: 'include'
        });
    }
    
    if (!response.ok) throw new Error('Failed to get outfit details');
    return await response.json();
}

async function applyOutfit(outfitId) {
    const csrfToken = await getCsrfToken();
    const details = await getOutfitDetails(outfitId);
    
    console.log('Applying outfit:', details.name);
    
    // 1. Set assets
    const assetIds = details.assets.map(a => a.id || a);
    await fetch('https://avatar.roblox.com/v2/avatar/set-wearing-assets', {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': csrfToken
        },
        body: JSON.stringify({ assets: assetIds.map(id => ({ id })) })
    });
    
    // 2. Set body colors
    if (details.bodyColors) {
        await fetch('https://avatar.roblox.com/v1/avatar/set-body-colors', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken
            },
            body: JSON.stringify(details.bodyColors)
        });
    }
    
    // 3. Set scales
    if (details.scale) {
        await fetch('https://avatar.roblox.com/v1/avatar/set-scales', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken
            },
            body: JSON.stringify(details.scale)
        });
    }
    
    // 4. Trigger redraw
    await fetch('https://avatar.roblox.com/v1/avatar/redraw-thumbnail', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-CSRF-TOKEN': csrfToken }
    });
    
    return { outfit: { id: outfitId, name: details.name } };
}

async function randomizeOutfit() {
    const userId = await getAuthenticatedUserId();
    const outfits = await getUserOutfits(userId);
    
    if (outfits.length === 0) {
        throw new Error('No outfits found');
    }
    
    const randomIndex = Math.floor(Math.random() * outfits.length);
    const selected = outfits[randomIndex];
    
    return await applyOutfit(selected.id);
}

console.log('Background script loaded');

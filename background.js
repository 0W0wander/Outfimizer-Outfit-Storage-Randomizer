// Listen for keyboard shortcut commands
chrome.commands.onCommand.addListener(async (command) => {
    if (command === 'randomize-outfit') {
        console.log('Keyboard shortcut triggered');
        
        try {
            const result = await randomizeOutfit();
            const outfitName = result.outfit?.name || 'Unknown';
            
            // Send notification to active tab
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tabs[0] && tabs[0].url && tabs[0].url.includes('roblox.com')) {
                await chrome.tabs.sendMessage(tabs[0].id, {
                    action: 'showOutfitNotification',
                    outfitName: outfitName,
                    success: true
                });
            }
        } catch (error) {
            console.error('Shortcut failed:', error);
        }
    }
});
// Outfimizer Background Service Worker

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
            return { outfits: await getUserOutfits(request.userId, request.isEditable) };
        case 'getOutfitDetails':
            return { details: await getOutfitDetails(request.outfitId) };
        case 'applyOutfit':
            return { result: await applyOutfit(request.outfitId) };
        case 'randomizeOutfit':
            return { result: await randomizeOutfit() };
        case 'getSavedOutfits':
            return { outfits: await getSavedOutfits() };
        case 'saveOutfit':
            return { result: await saveOutfit(request.outfit) };
        case 'applySavedOutfit':
            return { result: await applySavedOutfit(request.outfitId) };
                case 'deleteSavedOutfit':
            return { result: await deleteSavedOutfit(request.outfitId) };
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

async function getUserOutfits(userId, isEditable = true) {
    const url = `https://avatar.roblox.com/v2/avatar/users/${userId}/outfits?itemsPerPage=50&isEditable=${isEditable}&outfitType=Avatar`;
    const response = await fetch(url, { method: 'GET', credentials: 'include' });
    if (!response.ok) throw new Error('Failed to get outfits');
    return (await response.json()).data || [];
}

async function getOutfitDetails(outfitId) {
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


// Convert hex color to BrickColor ID for proper skin colors
function hexToBrickColorId(hex) {
    if (!hex) return 1001;
    
    const h = hex.toUpperCase().replace('#', '');
    
    // Common skin tone mappings
    const colorMap = {
        'FFFFFF': 1,       // White
        'F8F8F8': 1001,    // Institutional white
        '000000': 26,      // Black
        '1B2A35': 26,      // Black
        '694028': 192,     // Reddish brown
        'CC8E69': 1017,    // Nougat
        'D3A681': 1007,    // Pastel brown
        'EAB892': 5,       // Brick yellow
        'E8B69F': 1030,    // Pastel orange
    };
    
    if (colorMap[h]) return colorMap[h];
    
    // Default based on brightness
    try {
        const r = parseInt(h.substring(0, 2), 16);
        const g = parseInt(h.substring(2, 4), 16);
        const b = parseInt(h.substring(4, 6), 16);
        const brightness = (r + g + b) / 3;
        
        if (brightness > 200) return 1001;
        if (brightness > 150) return 1007;
        if (brightness > 100) return 1017;
        return 192;
    } catch (e) {
        return 1001;
    }
}

async function applyOutfit(outfitId) {
    const csrfToken = await getCsrfToken();
    const details = await getOutfitDetails(outfitId);
    
    // Set assets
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
    
    // Set body colors using BrickColor IDs
    if (details.bodyColors) {
        const colorsBody = {
            headColorId: details.bodyColors.headColorId || hexToBrickColorId(details.bodyColors.headColor3),
            torsoColorId: details.bodyColors.torsoColorId || hexToBrickColorId(details.bodyColors.torsoColor3),
            rightArmColorId: details.bodyColors.rightArmColorId || hexToBrickColorId(details.bodyColors.rightArmColor3),
            leftArmColorId: details.bodyColors.leftArmColorId || hexToBrickColorId(details.bodyColors.leftArmColor3),
            rightLegColorId: details.bodyColors.rightLegColorId || hexToBrickColorId(details.bodyColors.rightLegColor3),
            leftLegColorId: details.bodyColors.leftLegColorId || hexToBrickColorId(details.bodyColors.leftLegColor3)
        };
        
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
    
    // Set avatar type (R6/R15)
    if (details.playerAvatarType) {
        try {
            await fetch('https://avatar.roblox.com/v1/avatar/set-player-avatar-type', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken
                },
                body: JSON.stringify({ playerAvatarType: details.playerAvatarType })
            });
        } catch (e) {
            console.log('Could not set avatar type');
        }
    }
        // Set scales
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
    
    // Trigger redraw
    try {
        await fetch('https://avatar.roblox.com/v1/avatar/redraw-thumbnail', {
            method: 'POST',
            credentials: 'include',
            headers: { 'X-CSRF-TOKEN': csrfToken }
        });
    } catch (e) {}
    
    return { outfit: { id: outfitId, name: details.name } };
}

async function randomizeOutfit() {
    const userId = await getAuthenticatedUserId();
    const outfits = await getUserOutfits(userId, true);
    
    if (outfits.length === 0) {
        throw new Error('No outfits found');
    }
    
    const randomIndex = Math.floor(Math.random() * outfits.length);
    return await applyOutfit(outfits[randomIndex].id);
}

// Saved outfits management
async function getSavedOutfits() {
    return new Promise(resolve => {
        chrome.storage.local.get(['savedOutfits'], result => {
            resolve(result.savedOutfits || []);
        });
    });
}

async function saveOutfit(outfit) {
    const saved = await getSavedOutfits();
    const existingIndex = saved.findIndex(o => o.id === outfit.id);
    
    if (existingIndex >= 0) {
        saved[existingIndex] = outfit;
    } else {
        saved.push(outfit);
    }
    
    return new Promise((resolve, reject) => {
        chrome.storage.local.set({ savedOutfits: saved }, () => {
            if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
            } else {
                resolve({ saved: true, count: saved.length });
            }
        });
    });
}

async function deleteSavedOutfit(outfitId) {
    const saved = await getSavedOutfits();
    const filtered = saved.filter(o => o.id !== outfitId);
    
    return new Promise((resolve, reject) => {
        chrome.storage.local.set({ savedOutfits: filtered }, () => {
            if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
            } else {
                resolve({ deleted: true, count: filtered.length });
            }
        });
    });
}


// Apply a saved outfit from storage
async function applySavedOutfit(outfitId) {
    const saved = await getSavedOutfits();
    const outfit = saved.find(o => o.id === outfitId);
    
    if (!outfit) {
        throw new Error('Outfit not found in saved outfits');
    }
    
    const csrfToken = await getCsrfToken();
    
    // Apply assets
    await fetch('https://avatar.roblox.com/v2/avatar/set-wearing-assets', {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': csrfToken
        },
        body: JSON.stringify({ assets: outfit.assets.map(a => ({ id: a.id || a })) })
    });
    
    // Apply body colors
    if (outfit.bodyColors || outfit.bodyColorIds) {
        const colorsBody = outfit.bodyColorIds || {
            headColorId: hexToBrickColorId(outfit.bodyColors?.headColor3),
            torsoColorId: hexToBrickColorId(outfit.bodyColors?.torsoColor3),
            rightArmColorId: hexToBrickColorId(outfit.bodyColors?.rightArmColor3),
            leftArmColorId: hexToBrickColorId(outfit.bodyColors?.leftArmColor3),
            rightLegColorId: hexToBrickColorId(outfit.bodyColors?.rightLegColor3),
            leftLegColorId: hexToBrickColorId(outfit.bodyColors?.leftLegColor3)
        };
        
        await fetch('https://avatar.roblox.com/v1/avatar/set-body-colors', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken
            },
            body: JSON.stringify(colorsBody)
        });
    }
    
    // Apply scales
    if (outfit.scale) {
        await fetch('https://avatar.roblox.com/v1/avatar/set-scales', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken
            },
            body: JSON.stringify(outfit.scale)
        });
    }
    
    // Apply avatar type
    if (outfit.playerAvatarType) {
        try {
            await fetch('https://avatar.roblox.com/v1/avatar/set-player-avatar-type', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken
                },
                body: JSON.stringify({ playerAvatarType: outfit.playerAvatarType })
            });
        } catch (e) {}
    }
    
    // Trigger redraw
    try {
        await fetch('https://avatar.roblox.com/v1/avatar/redraw-thumbnail', {
            method: 'POST',
            credentials: 'include',
            headers: { 'X-CSRF-TOKEN': csrfToken }
        });
    } catch (e) {}
    
    return { applied: true, outfit: { id: outfit.id, name: outfit.name } };
}

console.log('Outfimizer background script loaded');





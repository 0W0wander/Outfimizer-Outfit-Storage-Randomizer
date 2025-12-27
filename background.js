// Background Service Worker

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
        default:
            throw new Error('Unknown action: ' + request.action);
    }
}

async function getAuthenticatedUserId() {
    const response = await fetch('https://users.roblox.com/v1/users/authenticated', {
        method: 'GET',
        credentials: 'include'
    });
    
    if (!response.ok) {
        throw new Error('Failed to get authenticated user');
    }
    
    const data = await response.json();
    return data.id;
}

async function getUserOutfits(userId) {
    const url = `https://avatar.roblox.com/v2/avatar/users/${userId}/outfits?itemsPerPage=50&isEditable=true&outfitType=Avatar`;
    
    const response = await fetch(url, {
        method: 'GET',
        credentials: 'include'
    });
    
    if (!response.ok) {
        throw new Error('Failed to get outfits');
    }
    
    const data = await response.json();
    return data.data || [];
}

console.log('Background script loaded');

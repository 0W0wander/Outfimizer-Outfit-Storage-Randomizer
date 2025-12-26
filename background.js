// Background Service Worker

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Background received:', request.action);
    
    if (request.action === 'getAuthenticatedUserId') {
        getAuthenticatedUserId()
            .then(userId => sendResponse({ success: true, userId }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }
});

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

console.log('Background script loaded');

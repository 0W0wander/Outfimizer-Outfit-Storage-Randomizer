// Popup script
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Popup loaded');
    
    const statusEl = document.getElementById('status');
    
    // Load user info
    try {
        statusEl.textContent = 'Loading...';
        const userResponse = await chrome.runtime.sendMessage({ action: 'getAuthenticatedUserId' });
        
        if (userResponse.success) {
            const outfitsResponse = await chrome.runtime.sendMessage({
                action: 'getUserOutfits',
                userId: userResponse.userId
            });
            
            if (outfitsResponse.success) {
                statusEl.textContent = `Found ${outfitsResponse.outfits.length} outfits`;
            }
        }
    } catch (error) {
        statusEl.textContent = 'Error: ' + error.message;
    }
    
    document.getElementById('btn-randomize').addEventListener('click', function() {
        statusEl.textContent = 'Randomizing...';
        // TODO: Implement
    });
});

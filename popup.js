// Popup script
document.addEventListener('DOMContentLoaded', async function() {
    const statusEl = document.getElementById('status');
    const outfitSelect = document.getElementById('outfit-select');
    let cachedUserId = null;
    
    // Load outfits
    async function loadOutfits() {
        try {
            statusEl.textContent = 'Loading...';
            
            if (!cachedUserId) {
                const userResponse = await chrome.runtime.sendMessage({ action: 'getAuthenticatedUserId' });
                if (!userResponse.success) throw new Error(userResponse.error);
                cachedUserId = userResponse.userId;
            }
            
            const response = await chrome.runtime.sendMessage({
                action: 'getUserOutfits',
                userId: cachedUserId
            });
            
            if (response.success) {
                outfitSelect.innerHTML = '<option value="">-- Select an outfit --</option>';
                response.outfits.forEach(outfit => {
                    const option = document.createElement('option');
                    option.value = outfit.id;
                    option.textContent = outfit.name;
                    outfitSelect.appendChild(option);
                });
                statusEl.textContent = `Loaded ${response.outfits.length} outfits`;
            }
        } catch (error) {
            statusEl.textContent = 'Error: ' + error.message;
        }
    }
    
    await loadOutfits();
    
    // Randomize button
    document.getElementById('btn-randomize').addEventListener('click', async () => {
        statusEl.textContent = 'Randomizing...';
        try {
            const response = await chrome.runtime.sendMessage({ action: 'randomizeOutfit' });
            if (response.success) {
                statusEl.textContent = 'Applied: ' + response.result.outfit.name;
            } else {
                statusEl.textContent = 'Error: ' + response.error;
            }
        } catch (error) {
            statusEl.textContent = 'Error: ' + error.message;
        }
    });
    
    // Apply selected button
    document.getElementById('btn-apply').addEventListener('click', async () => {
        const outfitId = outfitSelect.value;
        if (!outfitId) {
            statusEl.textContent = 'Please select an outfit';
            return;
        }
        
        statusEl.textContent = 'Applying...';
        try {
            const response = await chrome.runtime.sendMessage({
                action: 'applyOutfit',
                outfitId: parseInt(outfitId)
            });
            if (response.success) {
                statusEl.textContent = 'Applied: ' + response.result.outfit.name;
            } else {
                statusEl.textContent = 'Error: ' + response.error;
            }
        } catch (error) {
            statusEl.textContent = 'Error: ' + error.message;
        }
    });
});

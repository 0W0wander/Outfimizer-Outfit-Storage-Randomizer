// Outfimizer Popup Script
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Outfimizer popup loaded!');
    
    const statusEl = document.getElementById('status');
    const outfitSelect = document.getElementById('outfit-select');
    const savedList = document.getElementById('saved-outfits-list');
    
    let cachedUserId = null;
    let cachedOutfits = [];
    
    function setStatus(msg) {
        statusEl.textContent = msg;
    }
    
    // Load outfits from Roblox
    async function loadOutfits() {
        try {
            setStatus('Loading...');
            
            if (!cachedUserId) {
                const userRes = await chrome.runtime.sendMessage({ action: 'getAuthenticatedUserId' });
                if (!userRes.success) throw new Error(userRes.error);
                cachedUserId = userRes.userId;
            }
            
            const res = await chrome.runtime.sendMessage({
                action: 'getUserOutfits',
                userId: cachedUserId,
                isEditable: true
            });
            
            if (res.success) {
                cachedOutfits = res.outfits;
                outfitSelect.innerHTML = '<option value="">-- Select an outfit --</option>';
                res.outfits.forEach(outfit => {
                    const opt = document.createElement('option');
                    opt.value = outfit.id;
                    opt.textContent = outfit.name;
                    outfitSelect.appendChild(opt);
                });
                setStatus(`Loaded ${res.outfits.length} outfits`);
            }
        } catch (err) {
            setStatus('Error: ' + err.message);
        }
    }
    
    // Load saved outfits from storage
    async function loadSavedOutfits() {
        try {
            const res = await chrome.runtime.sendMessage({ action: 'getSavedOutfits' });
            
            if (res.success && res.outfits.length > 0) {
                savedList.innerHTML = '';
                res.outfits.forEach(outfit => {
                    const item = document.createElement('div');
                    item.className = 'outfit-item';
                    item.innerHTML = `
                        <span>${outfit.name}</span>
                        <div class="outfit-actions">
                            <button class="apply-btn" data-id="${outfit.id}">â–¶</button>
                            <button class="delete-btn" data-id="${outfit.id}">X</button>
                        </div>
                    `;
                    savedList.appendChild(item);
                });
                
                // Add event listeners
                savedList.querySelectorAll('.apply-btn').forEach(btn => {
                    btn.addEventListener('click', () => applySavedOutfit(parseInt(btn.dataset.id)));
                });
                savedList.querySelectorAll('.delete-btn').forEach(btn => {
                    btn.addEventListener('click', () => deleteSavedOutfit(parseInt(btn.dataset.id)));
                });
            } else {
                savedList.innerHTML = '<div class="empty-text">No saved outfits yet</div>';
            }
        } catch (err) {
            console.error('Failed to load saved:', err);
        }
    }
    
    async function applySavedOutfit(outfitId) {
        setStatus('Applying...');
        try {
            const res = await chrome.runtime.sendMessage({
                action: 'applySavedOutfit',
                outfitId: outfitId
            });
            if (res.success) {
                setStatus('Applied: ' + res.result.outfit.name);
            } else {
                setStatus('Error: ' + res.error);
            }
        } catch (err) {
            setStatus('Error: ' + err.message);
        }
    }
    
    async function deleteSavedOutfit(outfitId) {
        try {
            const res = await chrome.runtime.sendMessage({
                action: 'deleteSavedOutfit',
                outfitId: outfitId
            });
            if (res.success) {
                setStatus(`Deleted (${res.result.count} remaining)`);
                await loadSavedOutfits();
            }
        } catch (err) {
            setStatus('Error: ' + err.message);
        }
    }
    
    // Initialize
    await loadSavedOutfits();
    await loadOutfits();
    // Storage info
    async function updateStorageInfo() {
        try {
            const storageInfo = await chrome.storage.local.getBytesInUse(null);
            const storageUsedMB = (storageInfo / (1024 * 1024)).toFixed(2);
            const savedResponse = await chrome.runtime.sendMessage({ action: 'getSavedOutfits' });
            const savedCount = savedResponse.outfits ? savedResponse.outfits.length : 0;
            document.getElementById('storage-details').textContent = `Storage: ${storageUsedMB} MB / 10 MB â€¢ ${savedCount} outfits saved`;
        } catch (error) {
            document.getElementById('storage-details').textContent = 'Storage: Error';
        }
    }
    
    await updateStorageInfo();
    
    // Randomize button
    document.getElementById('btn-randomize').addEventListener('click', async () => {
        setStatus('Randomizing...');
        try {
            const res = await chrome.runtime.sendMessage({ action: 'randomizeOutfit' });
            if (res.success) {
                setStatus('Applied: ' + res.result.outfit.name);
            } else {
                setStatus('Error: ' + res.error);
            }
        } catch (err) {
            setStatus('Error: ' + err.message);
        }
    });
    
    // Apply selected
    document.getElementById('btn-apply').addEventListener('click', async () => {
        const outfitId = outfitSelect.value;
        if (!outfitId) {
            setStatus('Select an outfit first');
            return;
        }
        await applySavedOutfit(parseInt(outfitId));
    });
    
    // Save outfit
    document.getElementById('btn-save').addEventListener('click', async () => {
        const outfitId = outfitSelect.value;
        if (!outfitId) {
            setStatus('Select an outfit first');
            return;
        }
        
        setStatus('Saving...');
        try {
            const detailsRes = await chrome.runtime.sendMessage({
                action: 'getOutfitDetails',
                outfitId: parseInt(outfitId)
            });
            
            if (!detailsRes.success) throw new Error(detailsRes.error);
            
            const details = detailsRes.details;
            const outfitToSave = {
                id: details.id,
                name: details.name,
                assets: details.assets,
                bodyColors: details.bodyColors,
                scale: details.scale,
                savedAt: new Date().toISOString()
            };
            
            const saveRes = await chrome.runtime.sendMessage({
                action: 'saveOutfit',
                outfit: outfitToSave
            });
            
            if (saveRes.success) {
                setStatus(`Saved! (${saveRes.result.count} total)`);
                await loadSavedOutfits();
            } else {
                throw new Error(saveRes.error);
            }
        } catch (err) {
            setStatus('Error: ' + err.message);
        }
    });
});





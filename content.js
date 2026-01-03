// Content Script - Adds dice button to avatar page

(function() {
    'use strict';

    function createDiceButton() {
        const btn = document.createElement('button');
        btn.id = 'roblox-outfit-dice';
        btn.innerHTML = 'ðŸŽ²';
        btn.title = 'Randomize Outfit';
        btn.className = 'roblox-outfit-dice-btn';
        
        btn.addEventListener('click', randomizeOutfit);
        return btn;
    }

    async function randomizeOutfit() {
        const btn = document.getElementById('roblox-outfit-dice');
        if (btn) btn.classList.add('loading');
        
        try {
            const response = await chrome.runtime.sendMessage({ action: 'randomizeOutfit' });
            if (response.success) {
                showNotification('Applied: ' + response.result.outfit.name, 'success');
            } else {
                showNotification('Error: ' + response.error, 'error');
            }
        } catch (error) {
            showNotification('Error: ' + error.message, 'error');
        } finally {
            if (btn) btn.classList.remove('loading');
        }
    }

    function showNotification(message, type) {
        const existing = document.getElementById('outfit-notification');
        if (existing) existing.remove();
        
        const notification = document.createElement('div');
        notification.id = 'outfit-notification';
        notification.className = 'roblox-outfit-notification roblox-outfit-notification-' + type;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => notification.remove(), 3000);
    }

    function injectDiceButton() {
        const avatarContainer = document.getElementById('avatar-web-app');
        if (!avatarContainer) return;
        if (document.getElementById('roblox-outfit-dice')) return;
        
        avatarContainer.appendChild(createDiceButton());
        console.log('Dice button injected');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(injectDiceButton, 1000));
    } else {
        setTimeout(injectDiceButton, 1000);
    }
})();


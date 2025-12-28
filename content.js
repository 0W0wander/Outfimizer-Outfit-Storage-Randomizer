// Content Script - Adds dice button to avatar page

(function() {
    'use strict';

    function createDiceButton() {
        const btn = document.createElement('button');
        btn.id = 'roblox-outfit-dice';
        btn.innerHTML = 'ðŸŽ²';
        btn.title = 'Randomize Outfit';
        btn.className = 'roblox-outfit-dice-btn';
        
        btn.addEventListener('click', () => {
            console.log('Dice clicked - TODO: implement');
        });
        
        return btn;
    }

    function injectDiceButton() {
        const avatarContainer = document.getElementById('avatar-web-app');
        if (!avatarContainer) return;
        if (document.getElementById('roblox-outfit-dice')) return;
        
        const btn = createDiceButton();
        avatarContainer.appendChild(btn);
        console.log('Dice button injected');
    }

    // Initialize when ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(injectDiceButton, 1000));
    } else {
        setTimeout(injectDiceButton, 1000);
    }
})();

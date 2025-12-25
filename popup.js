// Popup script
document.addEventListener('DOMContentLoaded', function() {
    console.log('Popup loaded');
    
    document.getElementById('btn-randomize').addEventListener('click', function() {
        document.getElementById('status').textContent = 'Randomizing...';
        // TODO: Implement randomization
    });
});

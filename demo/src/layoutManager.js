// Handles natural resizing of the interaction sidebar during development
// Keeping logic domain-specific rather than shoving everything into main.js

const interfaceDragState = {
    isCurrentlyResizing: false,
    captureStartX: 0,
    captureStartWidth: 0
};

export function setupDraggableSidebar() {
    const sidebarResizer = document.getElementById('projectSidebarResizer');
    const projectInteractionPanel = document.querySelector('.interaction-panel');
    
    // Quick validation just to ensure the DOM is laid out
    if (!sidebarResizer || !projectInteractionPanel) {
        console.warn("[Diagnostic] Resize boundary elements missing in the DOM wrapper.");
        return;
    }

    sidebarResizer.addEventListener('mousedown', (event) => {
        interfaceDragState.isCurrentlyResizing = true;
        interfaceDragState.captureStartX = event.clientX;
        
        // Storing the base rect width rather than parsing computed styles
        interfaceDragState.captureStartWidth = projectInteractionPanel.getBoundingClientRect().width;
        
        sidebarResizer.classList.add('resizing');
        document.body.style.cursor = 'col-resize';
        
        // Mute text selection temporarily while swiping the drag handle
        document.body.style.userSelect = 'none'; 
    });

    document.addEventListener('mousemove', (event) => {
        if (!interfaceDragState.isCurrentlyResizing) return;

        const cursorDifferential = event.clientX - interfaceDragState.captureStartX;
        let proposedNewWidth = interfaceDragState.captureStartWidth + cursorDifferential;

        // Practical boundaries - not letting the user completely eliminate the panes
        if (proposedNewWidth < 250) proposedNewWidth = 250;
        if (proposedNewWidth > window.innerWidth - 300) proposedNewWidth = window.innerWidth - 300;

        projectInteractionPanel.style.setProperty('--sidebar-width', `${proposedNewWidth}px`);
    });

    document.addEventListener('mouseup', () => {
        if (interfaceDragState.isCurrentlyResizing) {
            interfaceDragState.isCurrentlyResizing = false;
            sidebarResizer.classList.remove('resizing');
            
            // Release cursor overrides
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        }
    });
}

// Hook onto standard browser load cycles
document.addEventListener('DOMContentLoaded', setupDraggableSidebar);

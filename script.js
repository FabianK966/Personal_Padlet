document.addEventListener('DOMContentLoaded', () => {
    const board = document.getElementById('board');
    const addBtn = document.getElementById('add-card');
    const popup = document.getElementById('create-popup');
    const closePopup = document.getElementById('close-popup');
    const addToBoard = document.getElementById('add-to-board');
    const popupText = document.getElementById('popup-text');
    const preview = document.getElementById('preview');
    const toolbarBtns = document.querySelectorAll('.toolbar button');
    const colorBtns = document.querySelectorAll('#color-picker button');
    const exportBtn = document.getElementById('export-btn');
    const importBtn = document.getElementById('import-btn');
    const importInput = document.getElementById('import-input');
    const fileInput = document.getElementById('file-input');

    let currentContent = { type: 'text', data: '' };
    let currentColor = '#4a7eff';
    let isNoteCard = false;

    // Farbe wählen
    colorBtns.forEach(btn => {
        btn.style.background = btn.dataset.color;
        btn.addEventListener('click', () => {
            colorBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentColor = btn.dataset.color;
        });
    });
    colorBtns[0].classList.add('active');

    // Popup öffnen/schließen
    addBtn.addEventListener('click', () => {
        popup.classList.remove('hidden');
        popupText.focus();
    });
    closePopup.addEventListener('click', () => popup.classList.add('hidden'));

    // Toolbar Tools
    toolbarBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tool = btn.dataset.tool;
            if (tool === 'note') {
                isNoteCard = true;
                currentContent = { type: 'text', data: popupText.value };
                preview.innerHTML = `<div style="background:#fffde7;padding:16px;border-radius:12px;color:#333;">
                    <strong>Notiz</strong><br>${popupText.value || 'Deine Notiz...'}</div>`;
            }
            if (tool === 'link') openLinkPrompt();
            if (tool === 'upload') fileInput.click();
            if (tool === 'camera') openCamera();
            if (tool === 'more') alert('Mehr Features!');
        });
    });

    // Link Prompt
    function openLinkPrompt(url = prompt('Link einfügen:')) {
        if (!url) return;
        let embedSrc = url;
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
            const videoId = url.split('v=')[1] || url.split('/').pop();
            embedSrc = `https://www.youtube.com/embed/${videoId}`;
        }
        if (url.endsWith('.pdf')) {
            embedSrc = `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
        }
        currentContent = { type: 'iframe', data: embedSrc };
        preview.innerHTML = `<iframe src="${embedSrc}" style="width:100%;height:200px;border:none;"></iframe>`;
    }

    // Bild Upload
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            currentContent = { type: 'image', data: ev.target.result };
            preview.innerHTML = `<img src="${ev.target.result}" style="max-width:100%;border-radius:8px;">`;
        };
        reader.readAsDataURL(file);
    });

    // Kamera
    function openCamera() {
        navigator.mediaDevices.getUserMedia({ video: true })
            .then(stream => {
                const video = document.createElement('video');
                video.srcObject = stream;
                video.play();
                preview.innerHTML = ''; preview.appendChild(video);
            })
            .catch(() => alert('Kamera nicht erlaubt'));
    }

    // Karte hinzufügen
    addToBoard.addEventListener('click', () => {
        const x = Math.random() * (window.innerWidth - 300) + 50;
        const y = Math.random() * (window.innerHeight - 200) + 50;
        const card = createCard(popupText.value, x, y, currentContent, currentColor, isNoteCard);
        board.appendChild(card);
        makeDraggable(card);
        makeResizable(card);
        saveCards();
        popup.classList.add('hidden');
        resetPopup();
    });

    function resetPopup() {
        popupText.value = '';
        preview.innerHTML = '';
        currentContent = { type: 'text', data: '' };
        isNoteCard = false;
        colorBtns.forEach(b => b.classList.remove('active'));
        colorBtns[0].classList.add('active');
        currentColor = '#4a7eff';
    }

    // Karte erstellen
    function createCard(text, x, y, content, color, isNote) {
        const card = document.createElement('div');
        card.className = `card ${isNote ? 'note-card' : ''}`;
        card.style.left = `${x}px`;
        card.style.top = `${y}px`;
        card.style.borderColor = isNote ? '#ffd43b' : color;
        card.style.width = '280px';
        card.style.height = '220px';

        let inner = `<div class="drag-bar"></div><textarea placeholder="Notiz bearbeiten...">${text}</textarea><div class="like">♡</div><div class="resize-handle">☰</div>`;

        if (content.type === 'iframe' || content.type === 'image') {
            inner = `<div class="drag-bar"></div><div class="content">
                ${content.type === 'iframe' ? `<iframe src="${content.data}"></iframe>` : `<img src="${content.data}">`}
            </div><div class="like">♡</div><div class="resize-handle">☰</div>`;
        }

        card.innerHTML = inner;

        card.addEventListener('dblclick', () => {
            if (confirm('Karte löschen?')) { card.remove(); saveCards(); }
        });

        if (card.querySelector('textarea')) {
            card.querySelector('textarea').addEventListener('input', saveCards);
        }

        card.querySelector('.like').addEventListener('click', (e) => {
            e.stopPropagation();
            const like = e.target;
            like.classList.toggle('liked');
            like.textContent = like.classList.contains('liked') ? '♥' : '♡';
            saveCards();
        });

        return card;
    }

// Drag – AUTOMATISCH stoppt beim Loslassen!
function makeDraggable(el) {
    const dragBar = el.querySelector('.drag-bar');
    if (!dragBar) return;

    let isDragging = false;
    let offsetX, offsetY;

    // Start: Maus gedrückt halten auf Drag-Bar
    dragBar.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        isDragging = true;
        dragBar.style.cursor = 'grabbing';
        el.style.zIndex = 1000;
        const rect = el.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;
    });

    // Bewegen
    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        el.style.left = `${e.clientX - offsetX}px`;
        el.style.top = `${e.clientY - offsetY}px`;
    });

    // Stop: Maus loslassen (ÜBERALL!)
    document.addEventListener('mouseup', (e) => {
        if (!isDragging) return;
        isDragging = false;
        dragBar.style.cursor = 'grab';
        el.style.zIndex = 10;
        saveCards(); // Position speichern
    });

    // Verhindere Drag in Textarea/Bild
    el.addEventListener('mousedown', (e) => {
        if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'IFRAME' || e.target.tagName === 'IMG') {
            e.stopPropagation();
        }
    });
}
 

    // Resize
    function makeResizable(el) {
        const handle = el.querySelector('.resize-handle');
        if (!handle) return;

        let isResizing = false;
        let startX, startY, startWidth, startHeight;

        handle.addEventListener('mousedown', (e) => {
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = el.offsetWidth;
            startHeight = el.offsetHeight;
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            const newWidth = startWidth + (e.clientX - startX);
            const newHeight = startHeight + (e.clientY - startY);
            el.style.width = `${Math.max(200, newWidth)}px`;
            el.style.height = `${Math.max(150, newHeight)}px`;
        });

        document.addEventListener('mouseup', () => {
            if (isResizing) {
                isResizing = false;
                saveCards();
            }
        });
    }

    // Drag & Drop auf Board
    board.addEventListener('dragover', e => e.preventDefault());
    board.addEventListener('drop', (e) => {
        e.preventDefault();
        const url = e.dataTransfer.getData('text/uri-list');
        const file = e.dataTransfer.files[0];
        if (url) openLinkPrompt(url);
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const card = createCard('', e.clientX - 140, e.clientY - 100, { type: 'image', data: ev.target.result }, currentColor, false);
                board.appendChild(card);
                makeDraggable(card);
                makeResizable(card);
                saveCards();
            };
            reader.readAsDataURL(file);
        }
    });

    // Export/Import
    exportBtn.addEventListener('click', () => {
        const data = localStorage.getItem('padletCards') || '[]';
        const blob = new Blob([data], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'mein-padlet.json';
        link.click();
    });

    importBtn.addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            localStorage.setItem('padletCards', ev.target.result);
            location.reload();
        };
        reader.readAsText(file);
    });

    // Speichern/Laden
    function saveCards() {
        const cards = [];
        document.querySelectorAll('.card').forEach(card => {
            const textarea = card.querySelector('textarea');
            const like = card.querySelector('.like');
            const iframe = card.querySelector('iframe');
            const img = card.querySelector('img');
            const isNote = card.classList.contains('note-card');
            cards.push({
                text: textarea ? textarea.value : '',
                x: parseInt(card.style.left) || 0,
                y: parseInt(card.style.top) || 0,
                width: card.style.width,
                height: card.style.height,
                color: card.style.borderColor,
                liked: like.classList.contains('liked'),
                isNote: isNote,
                content: iframe ? { type: 'iframe', data: iframe.src } : 
                         img ? { type: 'image', data: img.src } : 
                         { type: 'text', data: '' }
            });
        });
        localStorage.setItem('padletCards', JSON.stringify(cards));
    }

    function loadCards() {
        const saved = localStorage.getItem('padletCards');
        if (!saved) return;
        JSON.parse(saved).forEach(data => {
            const card = createCard(data.text, data.x, data.y, data.content, data.color, data.isNote);
            card.style.width = data.width;
            card.style.height = data.height;
            board.appendChild(card);
            makeDraggable(card);
            makeResizable(card);
            if (data.liked) {
                const like = card.querySelector('.like');
                like.classList.add('liked');
                like.textContent = '♥';
            }
        });
    }

    loadCards();
});
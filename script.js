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
    let zoomLevel = 1;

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

    // Popup
    addBtn.addEventListener('click', () => {
        popup.classList.remove('hidden');
        popupText.focus();
    });
    closePopup.addEventListener('click', () => popup.classList.add('hidden'));

    // Toolbar
    toolbarBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tool = btn.dataset.tool;
            if (tool === 'link') openLinkPrompt();
            if (tool === 'upload') fileInput.click();
            if (tool === 'camera') openCamera();
            if (tool === 'draw') openDraw();
            if (tool === 'more') alert('Mehr Features kommen bald!');
        });
    });

    // Link → Auto-Embed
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

    // Bild-Upload
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            currentContent = { type: 'image', data: ev.target.result };
            preview.innerHTML = `<img src="${ev.target.result}" style="max-width:100%;max-height:180px;border-radius:8px;">`;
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
                preview.innerHTML = '';
                preview.appendChild(video);
            })
            .catch(() => alert('Kamera nicht erlaubt'));
    }

    // Zeichnen
    function openDraw() {
        const canvas = document.createElement('canvas');
        canvas.width = 300; canvas.height = 200;
        preview.innerHTML = ''; preview.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        let drawing = false;
        canvas.addEventListener('mousedown', () => drawing = true);
        canvas.addEventListener('mouseup', () => {
            drawing = false;
            currentContent = { type: 'image', data: canvas.toDataURL() };
        });
        canvas.addEventListener('mousemove', (e) => {
            if (drawing) {
                ctx.fillStyle = 'black';
                ctx.fillRect(e.offsetX - 5, e.offsetY - 5, 10, 10);
            }
        });
    }

    // Absenden
    addToBoard.addEventListener('click', () => {
        const x = Math.random() * (window.innerWidth - 300) + 50;
        const y = Math.random() * (window.innerHeight - 200) + 50;
        const card = createCard(popupText.value, x, y, currentContent, currentColor);
        board.appendChild(card);
        makeDraggable(card);
        saveCards();
        popup.classList.add('hidden');
        resetPopup();
    });

    function resetPopup() {
        popupText.value = '';
        preview.innerHTML = '';
        currentContent = { type: 'text', data: '' };
        colorBtns.forEach(b => b.classList.remove('active'));
        colorBtns[0].classList.add('active');
        currentColor = '#4a7eff';
    }

    // Karte erstellen
    function createCard(text, x, y, content, color) {
        const card = document.createElement('div');
        card.className = 'card';
        card.style.left = `${x}px`;
        card.style.top = `${y}px`;
        card.style.borderColor = color;

        let inner = `<textarea placeholder="Bearbeiten...">${text}</textarea><div class="like">♡</div>`;
        if (content.type === 'iframe') inner += `<iframe src="${content.data}" style="width:100%;height:200px;border:none;margin-top:10px;"></iframe>`;
        if (content.type === 'image') inner += `<img src="${content.data}" style="max-width:100%;margin-top:10px;border-radius:8px;">`;
        card.innerHTML = inner;

        // Doppelklick → Löschen
        card.addEventListener('dblclick', () => {
            if (confirm('Karte löschen?')) {
                card.remove();
                saveCards();
            }
        });

        // Like & Text
        card.querySelector('textarea').addEventListener('input', saveCards);
        card.querySelector('.like').addEventListener('click', (e) => {
            e.stopPropagation();
            const like = e.target;
            like.classList.toggle('liked');
            like.textContent = like.classList.contains('liked') ? '♥' : '♡';
            saveCards();
        });

        return card;
    }

    // Drag & Drop
    function makeDraggable(el) {
        let isDragging = false, offsetX, offsetY;
        el.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'IFRAME') return;
            isDragging = true;
            const rect = el.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;
            el.style.zIndex = 1000;
        });
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            el.style.left = `${e.clientX - offsetX}px`;
            el.style.top = `${e.clientY - offsetY}px`;
        });
        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                el.style.zIndex = 10;
                saveCards();
            }
        });
    }

    // Zoom
    board.addEventListener('wheel', (e) => {
        e.preventDefault();
        zoomLevel += e.deltaY > 0 ? -0.1 : 0.1;
        zoomLevel = Math.max(0.5, Math.min(2, zoomLevel));
        board.style.transform = `scale(${zoomLevel})`;
        board.style.transformOrigin = 'center center';
    });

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
                const card = createCard('', e.clientX - 140, e.clientY - 100, { type: 'image', data: ev.target.result }, currentColor);
                board.appendChild(card);
                makeDraggable(card);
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
            cards.push({
                text: textarea.value,
                x: parseInt(card.style.left) || 0,
                y: parseInt(card.style.top) || 0,
                color: card.style.borderColor,
                liked: like.classList.contains('liked'),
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
            const card = createCard(data.text, data.x, data.y, data.content, data.color);
            board.appendChild(card);
            makeDraggable(card);
            if (data.liked) {
                const like = card.querySelector('.like');
                like.classList.add('liked');
                like.textContent = '♥';
            }
        });
    }

    loadCards();
});
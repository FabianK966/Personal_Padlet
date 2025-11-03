document.addEventListener('DOMContentLoaded', () => {
    const board = document.getElementById('board');
    const addBtn = document.getElementById('add-card');

    // Karten laden
    loadCards();

    // Neue Karte
    addBtn.addEventListener('click', () => {
        const card = createCard('Neue Notiz...', 
            Math.random() * (window.innerWidth - 300) + 50,
            Math.random() * (window.innerHeight - 200) + 50
        );
        board.appendChild(card);
        makeDraggable(card);
        saveCards();
    });

    // Karte erstellen
    function createCard(content, x, y) {
        const card = document.createElement('div');
        card.className = 'card';
        card.style.left = `${x}px`;
        card.style.top = `${y}px`;

        card.innerHTML = `
            <textarea placeholder="Klicke zum Bearbeiten...">${content}</textarea>
            <div class="like">♡</div>
        `;

        // Textänderung → speichern
        card.querySelector('textarea').addEventListener('input', saveCards);

        // Like-Button
        const like = card.querySelector('.like');
        like.addEventListener('click', (e) => {
            e.stopPropagation();
            like.classList.toggle('liked');
            like.textContent = like.classList.contains('liked') ? '♥' : '♡';
            saveCards();
        });

        return card;
    }

    // Drag & Drop
    function makeDraggable(el) {
        let isDragging = false;
        let offsetX, offsetY;

        el.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'TEXTAREA') return; // Nicht ziehen beim Text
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

    // Speichern in localStorage
    function saveCards() {
        const cards = [];
        document.querySelectorAll('.card').forEach(card => {
            const textarea = card.querySelector('textarea');
            const like = card.querySelector('.like');
            cards.push({
                content: textarea.value,
                x: parseInt(card.style.left) || 0,
                y: parseInt(card.style.top) || 0,
                liked: like.classList.contains('liked')
            });
        });
        localStorage.setItem('padletCards', JSON.stringify(cards));
    }

    // Laden aus localStorage
    function loadCards() {
        const saved = localStorage.getItem('padletCards');
        if (!saved) return;

        JSON.parse(saved).forEach(data => {
            const card = createCard(data.content, data.x, data.y);
            board.appendChild(card);
            makeDraggable(card);
            if (data.liked) {
                const like = card.querySelector('.like');
                like.classList.add('liked');
                like.textContent = '♥';
            }
        });
    }
});
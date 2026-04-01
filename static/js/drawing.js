/*
const canvas = document.getElementById('drawingCanvas');
const ctx = canvas.getContext('2d');
const penBtn = document.getElementById('penBtn');
const eraserBtn = document.getElementById('eraserBtn');
const clearBtn = document.getElementById('clearBtn');
const brushSize = document.getElementById('brushSize');
const sizeDisplay = document.getElementById('sizeDisplay');
const colorOptions = document.querySelectorAll('.color-option');
const whiteboardDataInput = document.getElementById('whiteboardData');
const threadForm = document.getElementById('threadForm');

// Drawing state
let isDrawing = false;
let currentTool = 'pen';
let currentColor = '#000000';
let currentSize = 3;

// Set canvas background to white
ctx.fillStyle = 'white';
ctx.fillRect(0, 0, canvas.width, canvas.height);

// Tool buttons
penBtn.addEventListener('click', () => {
    currentTool = 'pen';
    penBtn.classList.add('active');
    eraserBtn.classList.remove('active');
});

eraserBtn.addEventListener('click', () => {
    currentTool = 'eraser';
    eraserBtn.classList.add('active');
    penBtn.classList.remove('active');
});

clearBtn.addEventListener('click', () => {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
});

// Brush size
brushSize.addEventListener('input', (e) => {
    currentSize = e.target.value;
    sizeDisplay.textContent = currentSize + 'px';
});

// Color selection
colorOptions.forEach(option => {
    option.addEventListener('click', () => {
        colorOptions.forEach(opt => opt.classList.remove('selected'));
        option.classList.add('selected');
        currentColor = option.getAttribute('data-color');
    });
});

// Drawing functions
function startDrawing(e) {
    isDrawing = true;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
}

function draw(e) {
    if (!isDrawing) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (currentTool === 'pen') {
        ctx.strokeStyle = currentColor;
        ctx.lineWidth = currentSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineTo(x, y);
        ctx.stroke();
    } else if (currentTool === 'eraser') {
        ctx.clearRect(x - currentSize / 2, y - currentSize / 2, currentSize, currentSize);
    }
}

function stopDrawing() {
    isDrawing = false;
    ctx.closePath();
}

// Touch support for mobile
function startDrawingTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function drawTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function stopDrawingTouch(e) {
    e.preventDefault();
    const mouseEvent = new MouseEvent('mouseup', {});
    canvas.dispatchEvent(mouseEvent);
}

// Mouse events
canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', stopDrawing);

// Touch events
canvas.addEventListener('touchstart', startDrawingTouch);
canvas.addEventListener('touchmove', drawTouch);
canvas.addEventListener('touchend', stopDrawingTouch);

// Form submission - capture canvas as image data
threadForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Convert canvas to base64 image data
    const imageData = canvas.toDataURL('image/png');
    whiteboardDataInput.value = imageData;
    
    // Submit the form
    threadForm.submit();
});
*/
const canvas = document.getElementById('drawingCanvas');
const ctx = canvas.getContext('2d');
const penBtn = document.getElementById('penBtn');
const eraserBtn = document.getElementById('eraserBtn');
const clearBtn = document.getElementById('clearBtn');
const brushSize = document.getElementById('brushSize');
const sizeDisplay = document.getElementById('sizeDisplay');
const colorOptions = document.querySelectorAll('.color-option');
const threadForm = document.getElementById('threadForm');
const whiteboardDataInput = document.getElementById('whiteboardData');
const imageLoader = document.getElementById('imageLoader');

let drawing = false;
let mode = 'pen'; // 'pen' or 'eraser'
let currentColor = '#000000';
let currentSize = 3;

// --- INITIALIZE CANVAS ---
ctx.lineCap = 'round';
ctx.lineJoin = 'round';

// --- DRAWING LOGIC ---
function startDrawing(e) {
    drawing = true;
    draw(e);
}

function stopDrawing() {
    drawing = false;
    ctx.beginPath();
}

function draw(e) {
    if (!drawing) return;

    // Get correct mouse position relative to canvas
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.lineWidth = currentSize;
    
    if (mode === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out'; // "Cuts" holes in the drawing
    } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = currentColor;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
}

// --- IMAGE UPLOAD LOGIC ---
imageLoader.addEventListener('change', function(e) {
    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = function() {
            // Calculate scale to fit 80% of canvas
            let width = img.width;
            let height = img.height;
            const maxWidth = canvas.width * 0.8;
            const maxHeight = canvas.height * 0.8;

            if (width > maxWidth) {
                height *= maxWidth / width;
                width = maxWidth;
            }
            if (height > maxHeight) {
                width *= maxHeight / height;
                height = maxHeight;
            }

            const x = (canvas.width / 2) - (width / 2);
            const y = (canvas.height / 2) - (height / 2);
            
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(img, x, y, width, height);
        };
        img.src = event.target.result;
    };
    if (e.target.files[0]) reader.readAsDataURL(e.target.files[0]);
});

// --- TOOLBAR CONTROLS ---
penBtn.onclick = () => { mode = 'pen'; penBtn.classList.add('active'); eraserBtn.classList.remove('active'); };
eraserBtn.onclick = () => { mode = 'eraser'; eraserBtn.classList.add('active'); penBtn.classList.remove('active'); };
clearBtn.onclick = () => ctx.clearRect(0, 0, canvas.width, canvas.height);

brushSize.oninput = (e) => {
    currentSize = e.target.value;
    sizeDisplay.innerText = currentSize + 'px';
};

colorOptions.forEach(opt => {
    opt.onclick = () => {
        colorOptions.forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        currentColor = opt.getAttribute('data-color');
        mode = 'pen'; // Auto-switch to pen if a color is picked
    };
});

// --- SAVE TO FLASK ---
threadForm.onsubmit = () => {
    // Convert canvas to Base64 string and put it in the hidden input
    whiteboardDataInput.value = canvas.toDataURL('image/png');
};

// --- EVENT LISTENERS ---
canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', stopDrawing);
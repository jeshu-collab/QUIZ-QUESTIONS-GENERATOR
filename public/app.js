// --- 1. UI Elements ---
const form = document.getElementById('form');
const fileInput = document.getElementById('file');
const dropzone = document.getElementById('dropzone');
const uploadTitle = document.querySelector('.upload-label h3');
const resDiv = document.getElementById('results');

// --- 2. Visual Feedback: When a user selects a file ---
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        // Change the text to the file name and light up the box
        uploadTitle.innerHTML = `<span style="color: #a5b4fc;">📄 ${file.name}</span>`;
        dropzone.style.borderColor = "#6366f1"; // Accent color
        dropzone.style.background = "rgba(99, 102, 241, 0.1)";
    } else {
        // Reset if they cancel
        uploadTitle.innerText = "Upload Lecture PDF";
        dropzone.style.borderColor = "rgba(255,255,255,0.1)";
        dropzone.style.background = "transparent";
    }
});

// --- 3. Form Submission (Your Backend Logic) ---
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const file = fileInput.files[0];
    const text = document.getElementById('text').value;
    const num = document.getElementById('numQuestions').value || 20;

    // Build the payload for your backend
    const formData = new FormData();
    if (file) formData.append('file', file);
    formData.append('text', text);
    formData.append('numQuestions', num);

    // Sexy loading state
    resDiv.innerHTML = `
        <div style="text-align:center; padding: 40px; background: rgba(255,255,255,0.02); border-radius: 20px; border: 1px solid rgba(255,255,255,0.1); margin-top: 40px;">
            <div style="font-size: 30px; margin-bottom: 10px; animation: pulse 1.5s infinite;">🧠</div>
            <h3 style="margin:0; color: #a5b4fc;">Architecting your mastery quiz...</h3>
            <p style="color: rgba(255,255,255,0.5); font-size: 14px;">Analyzing deep context & extracting key concepts.</p>
        </div>
    `;

    try {
        const response = await fetch('/generate', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const err = await response.json();
            resDiv.innerHTML = `<p style="color:#ef4444; text-align:center; padding: 20px; background: rgba(239,68,68,0.1); border-radius: 12px;">Error: ${err.error}</p>`;
            return;
        }

        const data = await response.json();
        renderResults(data);

    } catch (err) {
        resDiv.innerHTML = `<p style="color:#ef4444; text-align:center; padding: 20px; background: rgba(239,68,68,0.1); border-radius: 12px;">Server error: Make sure your backend is running!</p>`;
    }
});

// --- 4. Render Results (Adapted for the Dark Theme) ---
function renderResults(data) {
    resDiv.innerHTML = '';

    // Add Tags
    if (data.tags && data.tags.length > 0) {
        resDiv.insertAdjacentHTML('beforeend', `
            <div style="margin: 40px 0 20px 0; display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
                <span style="color: rgba(255,255,255,0.5); font-size: 14px; align-self: center;">Detected Topics:</span>
                ${data.tags.map(tag => `<span style="background: rgba(99, 102, 241, 0.2); border: 1px solid rgba(99, 102, 241, 0.3); color: #a5b4fc; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${tag}</span>`).join('')}
            </div>
        `);
    }

    // Add Questions
    data.questions.forEach(q => {
        const div = document.createElement('div');
        // We add some inline styles here to make sure it matches the glassmorphism theme perfectly
        div.style.cssText = "background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.08); padding: 25px; border-radius: 20px; margin-bottom: 20px; backdrop-filter: blur(10px);";

        let difficultyColor = q.difficulty.toLowerCase() === 'hard' ? '#ec4899' : '#6366f1';

        let html = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <strong style="color: white; font-size: 18px;">Question ${q.id}</strong>
                <span style="background: ${difficultyColor}20; color: ${difficultyColor}; padding: 4px 10px; border-radius: 8px; font-size: 12px; font-weight: bold; text-transform: uppercase;">${q.difficulty}</span>
            </div>
            <p style="color: rgba(255,255,255,0.9); font-size: 16px; margin-bottom: 20px;">${escapeHtml(q.prompt)}</p>
            <ol style="color: rgba(255,255,255,0.7); line-height: 1.8; margin-left: 20px;">
        `;

        q.options.forEach(opt => {
            html += `<li style="margin-bottom: 8px;">${escapeHtml(opt)}</li>`;
        });
        html += '</ol>';

        div.innerHTML = html;
        resDiv.appendChild(div);
    });

    // Add Answer Key
    const answerDiv = document.createElement('div');
    answerDiv.style.cssText = "background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1); padding: 30px; border-radius: 20px; margin-top: 40px;";
    answerDiv.innerHTML = '<h3 style="color: #ec4899; margin-top: 0; display: flex; align-items: center; gap: 10px;"><span>🔑</span> Official Answer Key</h3>';

    const ul = document.createElement('ul');
    ul.style.cssText = "list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px;";

    for (const id in data.answerKey) {
        const li = document.createElement('li');
        li.style.cssText = "background: rgba(255,255,255,0.05); padding: 10px 15px; border-radius: 10px; font-size: 14px; color: rgba(255,255,255,0.8);";
        li.innerHTML = `<strong style="color: white;">Q${id}:</strong> ${escapeHtml(data.answerKey[id].answer)}`;
        ul.appendChild(li);
    }

    answerDiv.appendChild(ul);
    resDiv.appendChild(answerDiv);
}

// --- 5. Utilities ---
function escapeHtml(text) {
    if (!text) return '';
    return String(text).replace(/[&<>"']/g, function (c) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c];
    });
}
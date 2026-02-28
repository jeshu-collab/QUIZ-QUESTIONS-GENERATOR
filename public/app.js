document.getElementById('form').addEventListener('submit', async (e) => {
    e.preventDefault()

    const file = document.getElementById('file').files[0]
    const text = document.getElementById('text').value
    const num = document.getElementById('numQuestions').value || 20

    const formData = new FormData()
    if (file) formData.append('file', file)
    formData.append('text', text)
    formData.append('numQuestions', num)

    const resDiv = document.getElementById('results')
    resDiv.innerHTML = '<div style="text-align:center;font-weight:bold;">⚡ Processing Notes...</div>'

    try {
        const response = await fetch('/generate', {
            method: 'POST',
            body: formData
        })

        if (!response.ok) {
            const err = await response.json()
            resDiv.innerHTML = `<p style="color:red;">Error: ${err.error}</p>`
            return
        }

        const data = await response.json()
        renderResults(data)

    } catch (err) {
        resDiv.innerHTML = `<p style="color:red;">Server error</p>`
    }
})

function renderResults(data) {
    const resDiv = document.getElementById('results')
    resDiv.innerHTML = ''

    resDiv.insertAdjacentHTML('beforeend',
        `<p><strong>Topic Tags:</strong> ${data.tags.join(', ')}</p>`)

    data.questions.forEach(q => {
        const div = document.createElement('div')
        div.className = 'question'

        let html = `<strong>Q${q.id} (${q.difficulty})</strong><br>${escapeHtml(q.prompt)}<br><ol>`
        q.options.forEach(opt => {
            html += `<li>${escapeHtml(opt)}</li>`
        })
        html += '</ol>'

        div.innerHTML = html
        resDiv.appendChild(div)
    })

    const answerDiv = document.createElement('div')
    answerDiv.innerHTML = '<h3>Answer Key</h3>'
    const ul = document.createElement('ul')

    for (const id in data.answerKey) {
        const li = document.createElement('li')
        li.textContent = `Q${id}: ${data.answerKey[id].answer}`
        ul.appendChild(li)
    }

    answerDiv.appendChild(ul)
    resDiv.appendChild(answerDiv)
}

function escapeHtml(text) {
    if (!text) return ''
    return text.replace(/[&<>"']/g, function (c) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]
    })
}
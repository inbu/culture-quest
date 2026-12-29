const articleModal = document.getElementById('articleModal');
const gameModal = document.getElementById('gameModal');
const readerModal = document.getElementById('readerModal');
const loginModal = document.getElementById('loginModal');
const profileButton = document.getElementById('profileButton');
const adminPanel = document.getElementById('adminPanel');
const pendingArticles = document.getElementById('pendingArticles');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const articleForm = document.getElementById('articleForm');

let activeArticleCard = null;
let editingArticleCard = null;

// Demo credentials for the static GitHub Pages build.
// Production deployments should replace this with server-side authentication.
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'Culture2026!';
let isAdmin = sessionStorage.getItem('cultureQuestAdmin') === 'true';
const urlParams = new URLSearchParams(window.location.search);
const urlUsername = (urlParams.get('username') || '').trim().toLowerCase();
const urlPassword = urlParams.get('password') || '';

if (!isAdmin && urlUsername === ADMIN_USERNAME && urlPassword === ADMIN_PASSWORD) {
  isAdmin = true;
  sessionStorage.setItem('cultureQuestAdmin', 'true');
  const cleanUrl = window.location.pathname + window.location.hash;
  window.history.replaceState({}, document.title, cleanUrl);
  setTimeout(() => adminPanel.scrollIntoView({ behavior: 'smooth' }), 300);
}

let pending = JSON.parse(localStorage.getItem('cultureQuestPending') || '[]');

function openModal(modal) {
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

['addArticleHero', 'addArticleSection'].forEach(id => {
  document.getElementById(id).addEventListener('click', () => openModal(articleModal));
});

document.querySelectorAll('.modal-close').forEach(button => {
  button.addEventListener('click', () => closeModal(button.closest('.modal-backdrop')));
});

document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
  backdrop.addEventListener('click', event => {
    if (event.target === backdrop) closeModal(backdrop);
  });
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeModal(articleModal);
    closeModal(gameModal);
    closeModal(readerModal);
    closeModal(loginModal);
  }
});

// Publishing a community article
articleForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (editingArticleCard) return;
  const data = new FormData(articleForm);
  const imageFile = data.get('imageFile');
  let image = data.get('imageUrl').trim();
  if (!image && imageFile && imageFile.size) {
    if (imageFile.size > 4 * 1024 * 1024) {
      alert('Please choose an image smaller than 4 MB.');
      return;
    }
    image = await readImageFile(imageFile);
  }
  const submission = {
    id: Date.now().toString(),
    title: data.get('title').trim(),
    category: data.get('category'),
    body: data.get('body').trim(),
    image,
    status: 'pending'
  };
  pending.push(submission);
  localStorage.setItem('cultureQuestPending', JSON.stringify(pending));
  articleForm.reset();
  closeModal(articleModal);
  alert('Article submitted! It will appear after an administrator approves it.');
  if (isAdmin) updateLoginUI();
});

function updateLoginUI() {
  profileButton.querySelector('span').textContent = isAdmin ? 'Logout' : 'Login';
  profileButton.setAttribute('aria-label', isAdmin ? 'Log out' : 'Open account login');
  adminPanel.hidden = !isAdmin;
  if (isAdmin) renderPendingArticles();
}

profileButton.addEventListener('click', () => {
  if (isAdmin) {
    isAdmin = false;
    sessionStorage.removeItem('cultureQuestAdmin');
    updateLoginUI();
  } else {
    openModal(loginModal);
  }
});

document.getElementById('logoutButton').addEventListener('click', () => {
  isAdmin = false;
  sessionStorage.removeItem('cultureQuestAdmin');
  updateLoginUI();
});

function renderPendingArticles() {
  if (!pending.length) {
    pendingArticles.innerHTML = '<p>No articles are waiting for review.</p>';
    return;
  }

  pendingArticles.innerHTML = '';
  pending.forEach(article => {
    const card = document.createElement('article');
    card.className = 'pending-card';
    card.innerHTML = `
      ${article.image ? `<img src="${escapeHtml(article.image)}" alt="">` : ''}
      <span class="game-label" style="color:#777;border-color:#ccc">${escapeHtml(article.category)}</span>
      <h3>${escapeHtml(article.title)}</h3>
      <p>${escapeHtml(article.body)}</p>
      <div class="pending-actions">
        <button class="approve-button" type="button" data-action="approve" data-id="${article.id}">Approve</button>
        <button class="reject-button" type="button" data-action="reject" data-id="${article.id}">Reject</button>
      </div>`;
    pendingArticles.appendChild(card);
  });
}

pendingArticles.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || !isAdmin) return;
  const id = button.dataset.id;
  const article = pending.find(item => item.id === id);
  if (!article) return;

  if (button.dataset.action === 'approve') {
    addApprovedArticle(article);
  }
  pending = pending.filter(item => item.id !== id);
  localStorage.setItem('cultureQuestPending', JSON.stringify(pending));
  renderPendingArticles();
});

function addApprovedArticle(article) {
  const approved = JSON.parse(localStorage.getItem('cultureQuestApproved') || '[]');
  approved.push(article);
  localStorage.setItem('cultureQuestApproved', JSON.stringify(approved));
  createApprovedCard(article);
}

function createApprovedCard(article) {
  const card = document.createElement('article');
  card.className = 'story-card';
  card.dataset.category = article.category;
  card.dataset.body = article.body;
  card.dataset.image = article.image || '';
  card.dataset.id = article.id || '';
  card.innerHTML = article.image
    ? `<img src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title)}"><div class="story-meta"><span>${escapeHtml(article.category.toUpperCase())}</span><span>COMMUNITY</span></div><h3>${escapeHtml(article.title)}</h3>`
    : `<div style="height:220px;border-radius:4px;background:#e4b75c;display:grid;place-items:center;font:800 42px 'Manrope';color:#fff">${escapeHtml(article.category[0])}</div><div class="story-meta"><span>${escapeHtml(article.category.toUpperCase())}</span><span>COMMUNITY</span></div><h3>${escapeHtml(article.title)}</h3>`;
  document.getElementById('storyGrid').prepend(card);
  bindStoryCard(card);
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function escapeHtml(value) {
  const span = document.createElement('span');
  span.textContent = value;
  return span.innerHTML;
}

updateLoginUI();

const gameTitle = document.getElementById('gameTitle');
const gameContent = document.getElementById('gameContent');

document.querySelectorAll('[data-game]').forEach(button => {
  button.addEventListener('click', () => {
    const game = button.dataset.game;
    if (game === 'flip') startFlip();
    if (game === 'quiz') startQuiz();
    if (game === 'match') startMatch();
    openModal(gameModal);
  });
});

function startFlip() {
  gameTitle.textContent = 'Culture Flip';
  const pairPool = [
    ['Japan', 'Tea'], ['Mexico', 'Fiesta'], ['India', 'Diwali'],
    ['Ethiopia', 'Coffee'], ['Greece', 'Olives'], ['Brazil', 'Carnival'],
    ['Egypt', 'Pyramids'], ['Morocco', 'Mint Tea'], ['China', 'Calligraphy'],
    ['France', 'Croissant'], ['Kenya', 'Safari'], ['Thailand', 'Songkran']
  ];
  const selectedPairs = randomSample(pairPool, 4);
  const cards = shuffled(selectedPairs.flat());
  gameContent.innerHTML = `<p>Find the cards that connect.</p><div class="flip-grid"></div><p id="flipStatus"></p>`;
  const grid = gameContent.querySelector('.flip-grid');
  let openCard = null;
  let score = 0;

  cards.forEach(text => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'flip-card';
    card.textContent = '?';
    card.addEventListener('click', () => {
      if (card.classList.contains('revealed')) return;
      card.classList.add('revealed');
      card.textContent = text;
      if (!openCard) {
        openCard = card;
        return;
      }

      const isMatch = selectedPairs.some(pair =>
        pair.includes(openCard.textContent) && pair.includes(text)
      );
      if (isMatch) {
        score++;
        document.getElementById('flipStatus').textContent = `Matched ${score} pair${score === 1 ? '' : 's'}!`;
        openCard = null;
        if (score === 4) document.getElementById('flipStatus').textContent = 'Amazing — you found every culture pair!';
      } else {
        const first = openCard;
        setTimeout(() => {
          first.classList.remove('revealed'); first.textContent = '?';
          card.classList.remove('revealed'); card.textContent = '?';
        }, 700);
        openCard = null;
      }
    });
    grid.appendChild(card);
  });
}

function startQuiz() {
  gameTitle.textContent = 'World Trivia';
  const questionPool = [
    { q: 'Where did the ancient art of origami begin?', options: ['Japan', 'Korea', 'Thailand'], a: 'Japan' },
    { q: 'What dish originated in Naples, Italy?', options: ['Paella', 'Pizza', 'Couscous'], a: 'Pizza' },
    { q: 'Which language has the most native speakers?', options: ['English', 'Spanish', 'Mandarin Chinese'], a: 'Mandarin Chinese' },
    { q: 'Which country is famous for the pyramids of Giza?', options: ['Egypt', 'Jordan', 'Morocco'], a: 'Egypt' },
    { q: 'Where is the city of Marrakech located?', options: ['Tunisia', 'Morocco', 'Lebanon'], a: 'Morocco' },
    { q: 'What is the traditional Japanese art of flower arranging?', options: ['Ikebana', 'Batika', 'Kente'], a: 'Ikebana' },
    { q: 'Which country celebrates Día de los Muertos?', options: ['Mexico', 'Chile', 'Cuba'], a: 'Mexico' },
    { q: 'Where is the Samba dance strongly associated?', options: ['Brazil', 'Portugal', 'Argentina'], a: 'Brazil' },
    { q: 'Which city is known for the Acropolis?', options: ['Athens', 'Rome', 'Istanbul'], a: 'Athens' },
    { q: 'What country is the Taj Mahal located in?', options: ['India', 'Pakistan', 'Nepal'], a: 'India' }
  ];
  const questions = randomSample(questionPool, 5);
  let index = 0;
  let score = 0;

  function render() {
    const item = questions[index];
    gameContent.innerHTML = `<p>Question ${index + 1} of ${questions.length}</p><h3 style="font-family:Manrope;font-size:24px">${item.q}</h3>`;
    shuffled(item.options).forEach(option => {
      const button = document.createElement('button');
      button.className = 'quiz-option';
      button.textContent = option;
      button.addEventListener('click', () => {
        gameContent.querySelectorAll('.quiz-option').forEach(b => b.disabled = true);
        button.classList.add(option === item.a ? 'correct' : 'wrong');
        if (option === item.a) score++;
        setTimeout(() => {
          index++;
          if (index < questions.length) render();
          else gameContent.innerHTML = `<h3 style="font-family:Manrope;font-size:30px">You scored ${score}/${questions.length}</h3><p>${score === questions.length ? 'Worldly and wonderful!' : 'Keep exploring — every answer is a new discovery.'}</p>`;
        }, 700);
      });
      gameContent.appendChild(button);
    });
  }
  render();
}

function startMatch() {
  gameTitle.textContent = 'Place It!';
  const placePool = [
    { clue: 'I am famous for Machu Picchu.', answer: 'Peru', distractors: ['Chile', 'Bolivia'] },
    { clue: 'I am home to the pyramids of Giza.', answer: 'Egypt', distractors: ['Jordan', 'Greece'] },
    { clue: 'I am known as the land of the rising sun.', answer: 'Japan', distractors: ['China', 'South Korea'] },
    { clue: 'I am where the city of Marrakech is located.', answer: 'Morocco', distractors: ['Tunisia', 'Algeria'] },
    { clue: 'I am famous for the carnival in Rio.', answer: 'Brazil', distractors: ['Argentina', 'Uruguay'] },
    { clue: 'I am home to the Acropolis in Athens.', answer: 'Greece', distractors: ['Italy', 'Turkey'] },
    { clue: 'I am where the Taj Mahal stands.', answer: 'India', distractors: ['Nepal', 'Pakistan'] },
    { clue: 'I am known for ancient temples at Angkor Wat.', answer: 'Cambodia', distractors: ['Laos', 'Vietnam'] }
  ];
  const places = randomSample(placePool, 5);
  let index = 0;
  let score = 0;

  function render() {
    const item = places[index];
    gameContent.innerHTML = `<p>${item.clue}</p><div class="match-options"></div><p id="matchStatus"></p>`;
    shuffled([item.answer, ...item.distractors]).forEach(option => {
      const button = document.createElement('button');
      button.textContent = option;
      button.addEventListener('click', () => {
        gameContent.querySelectorAll('.match-options button').forEach(b => b.disabled = true);
        button.classList.add('selected');
        if (option === item.answer) score++;
        document.getElementById('matchStatus').textContent = option === item.answer ? 'Correct!' : `It was ${item.answer}.`;
        setTimeout(() => {
          index++;
          if (index < places.length) render();
          else gameContent.innerHTML = `<h3 style="font-family:Manrope;font-size:30px">Map score: ${score}/${places.length}</h3><p>Great navigating!</p>`;
        }, 850);
      });
      gameContent.querySelector('.match-options').appendChild(button);
    });
  }
  render();
}

// Story reading and editing
function bindStoryCard(card) {
  card.addEventListener('click', () => {
    activeArticleCard = card;
    document.getElementById('readerCategory').textContent = card.dataset.category || card.querySelector('.story-meta span')?.textContent || 'Story';
    document.getElementById('readerTitle').textContent = card.querySelector('h3').textContent;
    document.getElementById('readerBody').textContent = card.dataset.body || 'This article is available as a story preview. Administrators can add or edit full article content.';
    document.getElementById('editArticleButton').hidden = !isAdmin;
    const readerImage = document.getElementById('readerImage');
    const image = card.dataset.image || card.querySelector('img')?.src || '';
    readerImage.src = image;
    readerImage.alt = card.querySelector('h3')?.textContent || 'Article image';
    readerImage.hidden = !image;
    openModal(readerModal);
  });
}

// Existing stories are readable, but only administrators can edit.
document.querySelectorAll('.story-card').forEach((card, index) => {
  card.dataset.category = card.querySelector('.story-meta span')?.textContent || 'Culture';
  card.dataset.image = card.querySelector('img')?.src || '';
  card.dataset.body = [
    'Clothing is more than fashion. Across cultures, textiles, patterns and ceremonial dress communicate history, belonging and identity.',
    'Celebrations preserve shared memories and bring generations together through music, food, ritual and community.',
    'Everyday customs reveal how people build meaning through the ways they welcome guests, share meals and mark time.'
  ][index] || '';
  bindStoryCard(card);
});

JSON.parse(localStorage.getItem('cultureQuestApproved') || '[]').forEach(createApprovedCard);

document.getElementById('editArticleButton').addEventListener('click', () => {
  if (!isAdmin || !activeArticleCard) return;
  closeModal(readerModal);
  document.querySelector('[name="title"]').value = activeArticleCard.querySelector('h3').textContent;
  document.querySelector('[name="category"]').value = activeArticleCard.dataset.category || 'Traditions';
  document.querySelector('[name="body"]').value = activeArticleCard.dataset.body || '';
  document.querySelector('[name="imageUrl"]').value = activeArticleCard.dataset.image && !activeArticleCard.dataset.image.startsWith('data:') ? activeArticleCard.dataset.image : '';
  editingArticleCard = activeArticleCard;
  document.getElementById('articleTitle').textContent = 'Edit article';
  openModal(articleModal);
});

// Editing an approved article is an admin-only action.
articleForm.addEventListener('submit', async event => {
  if (!isAdmin || !editingArticleCard) return;
  event.preventDefault();
  const data = new FormData(articleForm);
  const title = data.get('title').trim();
  const category = data.get('category');
  const body = data.get('body').trim();
  const imageFile = data.get('imageFile');
  let image = data.get('imageUrl').trim();
  if (imageFile && imageFile.size) {
    if (imageFile.size > 4 * 1024 * 1024) {
      alert('Please choose an image smaller than 4 MB.');
      return;
    }
    image = await readImageFile(imageFile);
  }
  editingArticleCard.querySelector('h3').textContent = title;
  editingArticleCard.dataset.category = category;
  editingArticleCard.dataset.body = body;
  editingArticleCard.dataset.image = image;
  editingArticleCard.querySelector('.story-meta span').textContent = category.toUpperCase();

  const existingImage = editingArticleCard.querySelector('img');
  if (image) {
    if (existingImage) {
      existingImage.src = image;
      existingImage.alt = title;
    } else {
      const imageElement = document.createElement('img');
      imageElement.src = image;
      imageElement.alt = title;
      editingArticleCard.prepend(imageElement);
    }
  } else if (existingImage) {
    existingImage.remove();
  }

  if (editingArticleCard.dataset.id) {
    const approved = JSON.parse(localStorage.getItem('cultureQuestApproved') || '[]');
    const index = approved.findIndex(article => article.id === editingArticleCard.dataset.id);
    if (index >= 0) {
      approved[index] = { ...approved[index], title, category, body, image };
      localStorage.setItem('cultureQuestApproved', JSON.stringify(approved));
    }
  }

  articleForm.reset();
  document.getElementById('articleTitle').textContent = 'Add an article';
  editingArticleCard = null;
  closeModal(articleModal);
});

loginForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(loginForm);
  const username = data.get('username').trim().toLowerCase();
  const password = data.get('password');

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    isAdmin = true;
    sessionStorage.setItem('cultureQuestAdmin', 'true');
    loginForm.reset();
    loginError.hidden = true;
    closeModal(loginModal);
    updateLoginUI();
    adminPanel.scrollIntoView({ behavior: 'smooth' });
  } else {
    loginError.hidden = false;
  }
});

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomSample(items, count) {
  return shuffled(items).slice(0, Math.min(count, items.length));
}

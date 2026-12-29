const articleModal = document.getElementById('articleModal');
const gameModal = document.getElementById('gameModal');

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
  }
});

// Publishing a community article
const articleForm = document.getElementById('articleForm');
articleForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(articleForm);
  const title = data.get('title').trim();
  const category = data.get('category');
  const card = document.createElement('article');
  card.className = 'story-card';
  card.innerHTML = `
    <div style="height:220px;border-radius:4px;background:#e4b75c;display:grid;place-items:center;font:800 42px 'Manrope';color:#fff">${category[0]}</div>
    <div class="story-meta"><span>${category.toUpperCase()}</span><span>COMMUNITY</span></div>
    <h3>${escapeHtml(title)}</h3>`;
  document.getElementById('storyGrid').prepend(card);
  articleForm.reset();
  closeModal(articleModal);
  document.getElementById('stories').scrollIntoView({ behavior: 'smooth' });
});

function escapeHtml(value) {
  const span = document.createElement('span');
  span.textContent = value;
  return span.innerHTML;
}

// Topic cards provide a lightweight category filter experience
const topicCards = document.querySelectorAll('.topic-card');
topicCards.forEach(card => {
  card.addEventListener('click', () => {
    topicCards.forEach(item => item.style.borderColor = '');
    card.style.borderColor = '#ee745f';
    document.getElementById('stories').scrollIntoView({ behavior: 'smooth' });
  });
});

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
  const pairs = ['Japan', 'Tea', 'Mexico', 'Fiesta', 'India', 'Diwali', 'Ethiopia', 'Coffee'];
  const shuffled = [...pairs].sort(() => Math.random() - 0.5);
  gameContent.innerHTML = `<p>Find the cards that connect.</p><div class="flip-grid"></div><p id="flipStatus"></p>`;
  const grid = gameContent.querySelector('.flip-grid');
  let openCard = null;
  let score = 0;
  shuffled.forEach(text => {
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
      } else {
        const related = {
          Japan: 'Tea', Tea: 'Japan', Mexico: 'Fiesta', Fiesta: 'Mexico',
          India: 'Diwali', Diwali: 'India', Ethiopia: 'Coffee', Coffee: 'Ethiopia'
        };
        if (related[openCard.textContent] === text) {
          score += 1;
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
      }
    });
    grid.appendChild(card);
  });
}

function startQuiz() {
  gameTitle.textContent = 'World Trivia';
  const questions = [
    { q: 'Where did the ancient art of origami begin?', options: ['Japan', 'Korea', 'Thailand'], a: 'Japan' },
    { q: 'What dish originated in Naples, Italy?', options: ['Paella', 'Pizza', 'Couscous'], a: 'Pizza' },
    { q: 'Which language has the most native speakers?', options: ['English', 'Spanish', 'Mandarin Chinese'], a: 'Mandarin Chinese' }
  ];
  let index = 0;
  let score = 0;

  function render() {
    const item = questions[index];
    gameContent.innerHTML = `<p>Question ${index + 1} of ${questions.length}</p><h3 style="font-family:Manrope;font-size:24px">${item.q}</h3>`;
    item.options.forEach(option => {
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
  const places = [
    { clue: 'I am famous for Machu Picchu.', answer: 'Peru' },
    { clue: 'I am the home of the pyramids of Giza.', answer: 'Egypt' },
    { clue: 'I am known as the land of the rising sun.', answer: 'Japan' }
  ];
  let index = 0;
  let score = 0;

  function render() {
    const item = places[index];
    gameContent.innerHTML = `<p>${item.clue}</p><div class="match-options"></div><p id="matchStatus"></p>`;
    const options = ['Peru', 'Egypt', 'Japan'].sort(() => Math.random() - 0.5);
    options.forEach(option => {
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

(function () {
  'use strict';

  const STORAGE_KEY = 'littleLearnersProgress';
  const emptyProgress = { stars: 0, storiesRead: [], activities: [], quizScores: [] };
  let progress = loadProgress();
  let currentStory = null;
  let mathActivity = null;
  let mathCorrect = 0;
  let activeGame = 'match';
  let matchState = null;
  let missingIndex = 0;
  let quizIndex = 0;
  let quizScore = 0;
  let quizFinished = false;
  let toastTimer;

  const stories = [
    {
      id: 'mango', title: 'Ama and the Missing Mango', emoji: '🥭', cover: 'cover-mango',
      summary: 'A sunny market morning brings Ama a fruity little mystery.',
      paragraphs: [
        'Ama went to the market with her grandmother. The market was full of bright cloth, friendly voices and the smell of warm bread.',
        'Grandma bought three ripe mangoes. She put them in a basket and asked Ama to watch them while she picked some tomatoes.',
        'When Ama looked again, one mango was missing! She saw a little trail of yellow drops. It led to a small goat hiding behind a basket.',
        'The goat gave a happy bleat. Ama laughed and shared a piece of mango with it. Then they walked home together.'
      ],
      questions: [
        { text: 'Where did Ama go with her grandmother?', options: ['The market', 'The beach', 'The moon'], answer: 'The market' },
        { text: 'How many mangoes did Grandma buy?', options: ['One', 'Three', 'Five'], answer: 'Three' },
        { text: 'Who had the missing mango?', options: ['A little goat', 'A bird', 'A big dog'], answer: 'A little goat' }
      ]
    },
    {
      id: 'school', title: 'Kofi’s First Day at School', emoji: '🎒', cover: 'cover-school',
      summary: 'Kofi meets a new friend on his first school day.',
      paragraphs: [
        'Kofi put on his clean blue uniform. He packed a pencil, a book and a banana for break time.',
        'At school, the classroom was bright and cheerful. Kofi felt a little shy, so he sat by the window and waved to his teacher.',
        'A girl called Abena smiled and showed him where to keep his bag. Soon they were drawing a big green tree together.',
        'When the bell rang, Kofi felt proud. He had learned a new song and made a new friend.'
      ],
      questions: [
        { text: 'What colour was Kofi’s uniform?', options: ['Blue', 'Red', 'Green'], answer: 'Blue' },
        { text: 'Who helped Kofi find a place for his bag?', options: ['Abena', 'Ama', 'Grandma'], answer: 'Abena' },
        { text: 'What did Kofi and Abena draw?', options: ['A green tree', 'A yellow bus', 'A fish'], answer: 'A green tree' }
      ]
    },
    {
      id: 'goat', title: 'The Little Goat That Got Lost', emoji: '🐐', cover: 'cover-goat',
      summary: 'A kind village helps a little goat find its way home.',
      paragraphs: [
        'One morning, Nunu the little goat followed a butterfly out of the yard. The butterfly danced past a cocoa tree and over a small bridge.',
        'Soon Nunu could not see home. She gave a tiny “maa!” A farmer heard her and came to help.',
        'The farmer asked people near the water pump if they knew the goat. A boy named Yaw recognised Nunu’s red ribbon.',
        'Yaw walked Nunu back to her family. She was glad to be home, and the butterfly rested on the gate.'
      ],
      questions: [
        { text: 'What did Nunu follow?', options: ['A butterfly', 'A bird', 'A ball'], answer: 'A butterfly' },
        { text: 'Where did the farmer ask people?', options: ['Near the water pump', 'At the airport', 'In a shop'], answer: 'Near the water pump' },
        { text: 'How did Yaw know the goat?', options: ['Her red ribbon', 'Her blue shoes', 'Her bell'], answer: 'Her red ribbon' }
      ]
    }
  ];

  const countingSets = [
    { emoji: '🥭', name: 'mangoes', count: 4 },
    { emoji: '🍊', name: 'oranges', count: 6 },
    { emoji: '📚', name: 'books', count: 3 },
    { emoji: '⚽', name: 'balls', count: 5 }
  ];
  const missingWords = [
    { word: 'C_T', answer: 'A', options: ['A', 'E', 'O'] },
    { word: 'D_G', answer: 'O', options: ['A', 'O', 'U'] },
    { word: 'B_LL', answer: 'A', options: ['E', 'A', 'I'] },
    { word: 'M_NGO', answer: 'A', options: ['I', 'A', 'O'] },
    { word: 'F_SH', answer: 'I', options: ['A', 'I', 'U'] }
  ];
  const quizQuestions = [
    { question: 'Which word rhymes with “cat”?', options: ['Hat', 'Sun', 'Book'], answer: 'Hat', topic: 'English' },
    { question: 'What is 4 + 3?', options: ['6', '7', '8'], answer: '7', topic: 'Maths' },
    { question: 'Which animal says “moo”?', options: ['A cow', 'A goat', 'A hen'], answer: 'A cow', topic: 'Animals' },
    { question: 'What do we use when it rains?', options: ['An umbrella', 'A spoon', 'A pillow'], answer: 'An umbrella', topic: 'General knowledge' },
    { question: 'How many legs does a spider have?', options: ['Six', 'Eight', 'Four'], answer: 'Eight', topic: 'Animals' },
    { question: 'Which letter comes after B?', options: ['A', 'C', 'D'], answer: 'C', topic: 'English' },
    { question: 'What is 10 - 4?', options: ['5', '6', '7'], answer: '6', topic: 'Maths' }
  ];

  // Load saved progress carefully so a damaged or old save never breaks the games.
  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || typeof saved !== 'object') return { ...emptyProgress };
      return {
        stars: Number.isFinite(saved.stars) && saved.stars >= 0 ? saved.stars : 0,
        storiesRead: Array.isArray(saved.storiesRead) ? saved.storiesRead : [],
        activities: Array.isArray(saved.activities) ? saved.activities : [],
        quizScores: Array.isArray(saved.quizScores) ? saved.quizScores.filter(Number.isFinite) : []
      };
    } catch (error) {
      return { ...emptyProgress };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
      showToast('Progress could not be saved on this device.');
    }
  }

  function showToast(message, withStar) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.toggle('star-toast', Boolean(withStar));
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  function celebrate() {
    for (let i = 0; i < 5; i += 1) {
      const sparkle = document.createElement('span');
      sparkle.className = 'sparkle';
      sparkle.style.left = (42 + Math.random() * 16) + 'vw';
      sparkle.style.top = (55 + Math.random() * 15) + 'vh';
      document.body.appendChild(sparkle);
      window.setTimeout(function () { sparkle.remove(); }, 800);
    }
  }

  function earnStar(message) {
    progress.stars += 1;
    saveProgress();
    updateProgressUI();
    showToast(message || 'Amazing! You got it!', true);
    celebrate();
  }

  function markActivity(id) {
    if (!progress.activities.includes(id)) {
      progress.activities.push(id);
      saveProgress();
      updateProgressUI();
    }
  }

  function updateProgressUI() {
    ['header-star-count', 'home-star-count', 'reward-star-count'].forEach(function (id) {
      const element = document.getElementById(id);
      if (element) element.textContent = progress.stars;
    });
    document.getElementById('stories-read-count').textContent = progress.storiesRead.length;
    document.getElementById('activities-count').textContent = progress.activities.length;
    document.getElementById('best-quiz-score').textContent = progress.quizScores.length
      ? Math.max.apply(null, progress.quizScores) + ' / ' + quizQuestions.length : '—';
    document.getElementById('maths-score').textContent = mathCorrect;
    renderBadges();
  }

  function renderBadges() {
    const badges = [
      { title: 'First Story Read', note: 'Read your first story', icon: '📚', earned: progress.storiesRead.length > 0 },
      { title: 'Maths Star', note: 'Try a maths activity', icon: '🔢', earned: progress.activities.some(function (item) { return item.indexOf('math-') === 0; }) },
      { title: 'Word Explorer', note: 'Play a word game', icon: '🔤', earned: progress.activities.includes('game-missing') || progress.activities.includes('game-match') },
      { title: 'Quiz Champion', note: 'Finish a quick quiz', icon: '🏆', earned: progress.quizScores.length > 0 }
    ];
    document.getElementById('badge-grid').innerHTML = badges.map(function (badge) {
      return '<div class="badge' + (badge.earned ? ' earned' : '') + '"><span aria-hidden="true">' + badge.icon + '</span><strong>' +
        badge.title + '</strong><small>' + (badge.earned ? 'Badge earned!' : badge.note) + '</small></div>';
    }).join('');
  }

  function navigate(pageId) {
    const page = document.getElementById(pageId);
    if (!page) return;
    document.querySelectorAll('.page').forEach(function (section) { section.classList.toggle('active', section === page); });
    document.querySelectorAll('.nav-link').forEach(function (link) {
      const active = link.dataset.page === pageId;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelector('.main-nav').classList.remove('open');
    const menuToggle = document.querySelector('.menu-toggle');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    window.location.hash = pageId;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (pageId === 'rewards') updateProgressUI();
  }

  function renderStoryLibrary() {
    document.getElementById('story-library').innerHTML = stories.map(function (story) {
      return '<article class="story-card"><div class="story-cover ' + story.cover + '" aria-hidden="true"><span>' + story.emoji +
        '</span></div><div class="story-card-body"><span class="eyebrow">A LITTLE STORY</span><h2>' + story.title +
        '</h2><p>' + story.summary + '</p><button class="button" type="button" data-story="' + story.id + '">Read story <span aria-hidden="true">→</span></button></div></article>';
    }).join('');
  }

  function openStory(storyId) {
    currentStory = stories.find(function (story) { return story.id === storyId; });
    if (!currentStory) return;
    const reader = document.getElementById('story-reader');
    reader.hidden = false;
    document.getElementById('story-library').hidden = true;
    reader.innerHTML = '<div class="reader-top"><button class="reader-back" type="button" data-action="story-list">← All stories</button><span class="eyebrow">COSY UP AND READ</span></div>' +
      '<div class="reader-cover" aria-hidden="true">' + currentStory.emoji + '</div><h2 class="reader-title">' + currentStory.title + '</h2>' +
      '<div class="story-text">' + currentStory.paragraphs.map(function (paragraph) { return '<p>' + paragraph + '</p>'; }).join('') + '</div>' +
      '<div class="question-box"><h3>Let’s see what you remember!</h3><div id="story-questions">' +
      currentStory.questions.map(function (question, index) {
        return '<div class="question" data-question="' + index + '"><p>' + (index + 1) + '. ' + question.text + '</p><div class="answer-row">' +
          question.options.map(function (option) { return '<button class="choice-button" type="button" data-story-answer="' + option + '">' + option + '</button>'; }).join('') +
          '</div><div class="feedback" aria-live="polite"></div></div>';
      }).join('') + '</div><div class="feedback" id="story-finish" aria-live="polite"></div></div>';
      reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function closeStory() {
    currentStory = null;
    document.getElementById('story-reader').hidden = true;
    document.getElementById('story-library').hidden = false;
  }

  function checkStoryAnswer(button) {
    const box = button.closest('.question');
    const questionIndex = Number(box.dataset.question);
    const question = currentStory.questions[questionIndex];
    const feedback = box.querySelector('.feedback');
    const allButtons = box.querySelectorAll('.choice-button');
    if (box.dataset.solved === 'true') return;
    if (button.dataset.storyAnswer === question.answer) {
      box.dataset.solved = 'true';
      allButtons.forEach(function (item) { item.disabled = true; });
      button.classList.add('correct');
      feedback.textContent = 'Amazing! You got it!';
      feedback.className = 'feedback good';
      earnStar('Great job, superstar!');
      if (document.querySelectorAll('#story-questions .question[data-solved="true"]').length === currentStory.questions.length) {
        const alreadyRead = progress.storiesRead.includes(currentStory.id);
        if (!alreadyRead) {
          progress.storiesRead.push(currentStory.id);
          markActivity('story-' + currentStory.id);
          earnStar('Story complete! You earned a star!');
          updateProgressUI();
        }
        document.getElementById('story-finish').textContent = 'Story complete — you are a wonderful reader! 🌟';
        document.getElementById('story-finish').className = 'feedback good';
      }
    } else {
      button.classList.add('wrong');
      feedback.textContent = 'Almost there! Try again.';
      feedback.className = 'feedback try';
      window.setTimeout(function () { button.classList.remove('wrong'); }, 650);
    }
  }

  function createMathQuestion(type) {
    mathActivity = type;
    const panel = document.getElementById('math-activity');
    let questionText;
    let visual = '';
    let answer;
    if (type === 'count') {
      const item = countingSets[Math.floor(Math.random() * countingSets.length)];
      answer = item.count;
      questionText = 'How many ' + item.name + ' can you count?';
      visual = '<div class="math-objects" aria-label="' + item.count + ' ' + item.name + '">' + Array(item.count).fill(item.emoji).join(' ') + '</div>';
    } else {
      let first = Math.floor(Math.random() * 10) + 1;
      let second = Math.floor(Math.random() * 10) + 1;
      if (type === 'subtract' && second > first) { const swap = first; first = second; second = swap; }
      answer = type === 'add' ? first + second : first - second;
      questionText = first + (type === 'add' ? ' + ' : ' − ') + second + ' = ?';
    }
    const choices = makeChoices(answer, 4);
    panel.dataset.answer = String(answer);
    panel.dataset.answered = 'false';
    panel.innerHTML = '<span class="eyebrow">' + (type === 'count' ? 'COUNT CAREFULLY' : type === 'add' ? 'ADD THEM UP' : 'TAKE SOME AWAY') +
      '</span>' + visual + '<h2 class="math-question">' + questionText + '</h2><div class="choice-row math-choices">' +
      choices.map(function (choice) { return '<button type="button" class="choice-button" data-math-answer="' + choice + '">' + choice + '</button>'; }).join('') +
      '</div><div class="feedback" id="math-feedback" aria-live="polite"></div><div class="activity-actions"><button type="button" class="button button-next" id="math-next" disabled>Next question →</button></div>';
  }

  function makeChoices(answer, count) {
    const choices = new Set([answer]);
    while (choices.size < count) {
      const offset = Math.floor(Math.random() * 7) - 3;
      const candidate = Math.max(0, answer + (offset === 0 ? 2 : offset));
      choices.add(candidate);
    }
    return Array.from(choices).sort(function () { return Math.random() - 0.5; });
  }

  function checkMathAnswer(button) {
    const panel = document.getElementById('math-activity');
    if (panel.dataset.answered === 'true') return;
    const feedback = document.getElementById('math-feedback');
    if (button.dataset.mathAnswer === panel.dataset.answer) {
      panel.dataset.answered = 'true';
      panel.querySelectorAll('[data-math-answer]').forEach(function (choice) {
        choice.disabled = true;
        if (choice.dataset.mathAnswer === panel.dataset.answer) choice.classList.add('correct');
      });
      mathCorrect += 1;
      markActivity('math-' + mathActivity);
      earnStar('Amazing! You got it!');
      feedback.textContent = 'You’re doing wonderfully! ⭐';
      feedback.className = 'feedback good';
      document.getElementById('math-next').disabled = false;
      document.getElementById('maths-score').textContent = mathCorrect;
    } else {
      button.classList.add('wrong');
      feedback.textContent = 'Almost there! Try again.';
      feedback.className = 'feedback try';
      window.setTimeout(function () { button.classList.remove('wrong'); }, 650);
    }
  }

  function startMatchGame() {
    const items = [
      { icon: '🥭', word: 'mango' }, { icon: '📘', word: 'book' }, { icon: '⚽', word: 'ball' },
      { icon: '🐈', word: 'cat' }, { icon: '🏠', word: 'house' }
    ];
    matchState = { items: items, selectedPicture: null, matched: [], selectedWord: null };
    renderMatchGame();
  }

  function renderMatchGame() {
    const panel = document.getElementById('game-panel');
    const words = matchState.items.slice().sort(function () { return Math.random() - .5; });
    panel.innerHTML = '<h2>Match the picture to its word!</h2><p class="game-subtitle">Tap a picture, then tap the word that names it.</p><div class="match-board">' +
      '<div class="match-column">' + matchState.items.map(function (item) {
        const matched = matchState.matched.includes(item.word);
        return '<button type="button" class="match-item' + (matched ? ' matched' : '') + (matchState.selectedPicture === item.word ? ' selected' : '') +
          '" data-match-picture="' + item.word + '"' + (matched ? ' disabled' : '') + ' aria-label="Picture: ' + item.word + '">' + item.icon + '</button>';
      }).join('') + '</div><div class="match-column">' + words.map(function (item) {
        const matched = matchState.matched.includes(item.word);
        return '<button type="button" class="match-item word' + (matched ? ' matched' : '') + (matchState.selectedWord === item.word ? ' selected' : '') +
          '" data-match-word="' + item.word + '"' + (matched ? ' disabled' : '') + '>' + item.word + '</button>';
      }).join('') + '</div></div><div class="feedback" id="match-feedback" aria-live="polite">' +
      (matchState.matched.length === matchState.items.length ? 'Amazing! You matched them all! 🌟' : '') +
      '</div><button type="button" class="reset-button" data-action="restart-match">↻ Play again</button>';
    if (matchState.matched.length === matchState.items.length) markActivity('game-match');
  }

  function selectMatch(kind, value) {
    const feedback = document.getElementById('match-feedback');
    if (kind === 'picture') matchState.selectedPicture = value;
    else matchState.selectedWord = value;
    if (matchState.selectedPicture && matchState.selectedWord) {
      if (matchState.selectedPicture === matchState.selectedWord) {
        matchState.matched.push(value);
        matchState.selectedPicture = null;
        matchState.selectedWord = null;
        earnStar('A perfect match!');
        if (matchState.matched.length === matchState.items.length) {
          markActivity('game-match');
          showToast('You matched them all! Great job!', true);
        }
        renderMatchGame();
      } else {
        feedback.textContent = 'Not quite a pair. Try another word!';
        feedback.className = 'feedback try';
        const oldPicture = matchState.selectedPicture;
        const oldWord = matchState.selectedWord;
        window.setTimeout(function () {
          if (matchState && matchState.selectedPicture === oldPicture && matchState.selectedWord === oldWord) {
            matchState.selectedPicture = null;
            matchState.selectedWord = null;
            renderMatchGame();
          }
        }, 700);
      }
    } else renderMatchGame();
  }

  function renderMissingGame() {
    const item = missingWords[missingIndex];
    document.getElementById('game-panel').innerHTML = '<span class="quiz-progress">WORD ' + (missingIndex + 1) + ' OF ' + missingWords.length +
      '</span><h2>Which letter is missing?</h2><p class="game-subtitle">Say the word out loud, then pick the letter.</p><div class="missing-word">' +
      item.word + '</div><div class="choice-row letter-options">' + item.options.map(function (letter) {
        return '<button type="button" class="choice-button" data-missing-answer="' + letter + '">' + letter + '</button>';
      }).join('') + '</div><div class="feedback" id="missing-feedback" aria-live="polite"></div><div class="activity-actions"><button type="button" id="missing-next" class="button button-next" disabled>Next word →</button> <button type="button" class="reset-button" data-action="restart-missing">↻ Restart words</button></div>';
  }

  function checkMissingAnswer(button) {
    const item = missingWords[missingIndex];
    const feedback = document.getElementById('missing-feedback');
    if (document.getElementById('missing-next').disabled === false) return;
    if (button.dataset.missingAnswer === item.answer) {
      document.querySelectorAll('[data-missing-answer]').forEach(function (choice) {
        choice.disabled = true;
        if (choice.dataset.missingAnswer === item.answer) choice.classList.add('correct');
      });
      feedback.textContent = 'Great job, superstar!';
      feedback.className = 'feedback good';
      document.getElementById('missing-next').disabled = false;
      earnStar('Great job, superstar!');
      markActivity('game-missing');
    } else {
      button.classList.add('wrong');
      feedback.textContent = 'Almost there! Try again.';
      feedback.className = 'feedback try';
      window.setTimeout(function () { button.classList.remove('wrong'); }, 650);
    }
  }

  function renderQuiz() {
    const panel = document.getElementById('game-panel');
    if (quizFinished) {
      const percent = Math.round((quizScore / quizQuestions.length) * 100);
      panel.innerHTML = '<span class="eyebrow">QUIZ COMPLETE!</span><div class="quiz-result"><div aria-hidden="true" style="font-size:45px">🏆</div>' +
        '<h2>' + (percent >= 70 ? 'You’re a quiz superstar!' : 'You did a great job!') + '</h2><p>You got <strong>' + quizScore + ' out of ' +
        quizQuestions.length + '</strong> answers right.</p></div><button type="button" class="button button-primary" data-action="restart-quiz">Play again ↻</button>';
      return;
    }
    const item = quizQuestions[quizIndex];
    panel.innerHTML = '<span class="quiz-progress">QUESTION ' + (quizIndex + 1) + ' OF ' + quizQuestions.length + ' · ' + item.topic.toUpperCase() +
      '</span><h2 class="quiz-question">' + item.question + '</h2><div class="quiz-options">' + item.options.map(function (option) {
        return '<button type="button" class="choice-button" data-quiz-answer="' + option + '">' + option + '</button>';
      }).join('') + '</div><div class="feedback" id="quiz-feedback" aria-live="polite"></div><div class="activity-actions"><button type="button" id="quiz-next" class="button button-next" disabled>' +
      (quizIndex === quizQuestions.length - 1 ? 'See my score →' : 'Next question →') + '</button></div>';
  }

  function checkQuizAnswer(button) {
    if (!document.getElementById('quiz-next').disabled) return;
    const item = quizQuestions[quizIndex];
    const feedback = document.getElementById('quiz-feedback');
    const correct = button.dataset.quizAnswer === item.answer;
    document.querySelectorAll('[data-quiz-answer]').forEach(function (choice) {
      choice.disabled = true;
      if (choice.dataset.quizAnswer === item.answer) choice.classList.add('correct');
    });
    if (correct) {
      quizScore += 1;
      earnStar('Amazing! You got it!');
      feedback.textContent = 'That’s right! Keep it up!';
      feedback.className = 'feedback good';
    } else {
      button.classList.add('wrong');
      feedback.textContent = 'Good try! The answer is ' + item.answer + '.';
      feedback.className = 'feedback try';
    }
    document.getElementById('quiz-next').disabled = false;
  }

  function selectGame(game) {
    activeGame = game;
    document.querySelectorAll('.game-tab').forEach(function (tab) {
      const active = tab.dataset.game === game;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    if (game === 'match') startMatchGame();
    if (game === 'missing') { missingIndex = 0; renderMissingGame(); }
    if (game === 'quiz') { quizIndex = 0; quizScore = 0; quizFinished = false; renderQuiz(); }
  }

  document.addEventListener('click', function (event) {
    const pageControl = event.target.closest('[data-page]');
    if (pageControl) {
      event.preventDefault();
      navigate(pageControl.dataset.page);
      return;
    }
    const storyButton = event.target.closest('[data-story]');
    if (storyButton) { openStory(storyButton.dataset.story); return; }
    const storyAnswer = event.target.closest('[data-story-answer]');
    if (storyAnswer) { checkStoryAnswer(storyAnswer); return; }
    const mathMode = event.target.closest('[data-math]');
    if (mathMode) { createMathQuestion(mathMode.dataset.math); return; }
    const mathAnswer = event.target.closest('[data-math-answer]');
    if (mathAnswer) { checkMathAnswer(mathAnswer); return; }
    const gameTab = event.target.closest('[data-game]');
    if (gameTab) { selectGame(gameTab.dataset.game); return; }
    const matchPicture = event.target.closest('[data-match-picture]');
    if (matchPicture) { selectMatch('picture', matchPicture.dataset.matchPicture); return; }
    const matchWord = event.target.closest('[data-match-word]');
    if (matchWord) { selectMatch('word', matchWord.dataset.matchWord); return; }
    const missingAnswer = event.target.closest('[data-missing-answer]');
    if (missingAnswer) { checkMissingAnswer(missingAnswer); return; }
    const quizAnswer = event.target.closest('[data-quiz-answer]');
    if (quizAnswer) { checkQuizAnswer(quizAnswer); return; }
    const action = event.target.closest('[data-action]');
    if (action) {
      if (action.dataset.action === 'story-list') closeStory();
      if (action.dataset.action === 'restart-match') startMatchGame();
      if (action.dataset.action === 'restart-missing') { missingIndex = 0; renderMissingGame(); }
      if (action.dataset.action === 'restart-quiz') { quizIndex = 0; quizScore = 0; quizFinished = false; renderQuiz(); }
      return;
    }
    if (event.target.id === 'math-next') { createMathQuestion(mathActivity); return; }
    if (event.target.id === 'missing-next') {
      missingIndex = (missingIndex + 1) % missingWords.length;
      renderMissingGame();
      return;
    }
    if (event.target.id === 'quiz-next') {
      if (quizIndex === quizQuestions.length - 1) {
        quizFinished = true;
        progress.quizScores.push(quizScore);
        markActivity('game-quiz');
        saveProgress();
        updateProgressUI();
        renderQuiz();
      } else { quizIndex += 1; renderQuiz(); }
      return;
    }
    if (event.target.id === 'reset-progress') {
      if (window.confirm('Start fresh and clear all stars and progress on this device?')) {
        progress = { stars: 0, storiesRead: [], activities: [], quizScores: [] };
        saveProgress();
        updateProgressUI();
        showToast('Your star jar is ready for a new adventure!');
      }
    }
  });

  document.querySelector('.menu-toggle').addEventListener('click', function (event) {
    const isOpen = document.querySelector('.main-nav').classList.toggle('open');
    event.currentTarget.setAttribute('aria-expanded', String(isOpen));
    event.currentTarget.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  });

  window.addEventListener('hashchange', function () {
    const pageId = window.location.hash.slice(1);
    if (document.getElementById(pageId) && document.getElementById(pageId).classList.contains('page')) navigate(pageId);
  });

  renderStoryLibrary();
  selectGame(activeGame);
  updateProgressUI();
  const initialPage = window.location.hash.slice(1);
  if (document.getElementById(initialPage) && document.getElementById(initialPage).classList.contains('page')) navigate(initialPage);
})();

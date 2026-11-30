document.querySelectorAll('[data-filter]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(option => {
      const selected = option === button;
      option.classList.toggle('active', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('[data-category]').forEach(row => {
      row.hidden = button.dataset.filter !== 'All' && row.dataset.category !== button.dataset.filter;
    });
  });
});

const confusionSlider = document.getElementById('confusion');
const signalCanvas = document.getElementById('signal-trace');

function drawSignal(score) {
  if (!signalCanvas) return;
  const context = signalCanvas.getContext('2d');
  if (!context) return;

  const width = signalCanvas.clientWidth;
  const height = signalCanvas.clientHeight;
  const scale = window.devicePixelRatio || 1;
  signalCanvas.width = width * scale;
  signalCanvas.height = height * scale;
  context.scale(scale, scale);
  context.clearRect(0, 0, width, height);

  context.strokeStyle = '#e6e0f1';
  context.lineWidth = 1;
  for (let y = 20; y < height; y += 25) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  // Synthetic trace drawn only when the visitor changes the illustration.
  const amplitude = 8 + score * 25;
  context.strokeStyle = score >= 0.6 ? '#b25235' : '#7155c9';
  context.lineWidth = 2.5;
  context.beginPath();
  for (let x = 0; x <= width; x += 2) {
    const wave = Math.sin(x * 0.052) * Math.cos(x * 0.013) + Math.sin(x * 0.11) * 0.2;
    const y = height / 2 + wave * amplitude;
    if (x === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.stroke();
}

function updateTutoringIllustration() {
  const score = Number(confusionSlider.value) / 100;
  const state = document.getElementById('state');
  const support = document.getElementById('support');
  document.getElementById('prob').textContent = score.toFixed(2);

  let label = 'Confused';
  let response = 'Pause the lesson and re-explain the idea with an example.';
  let category = 'confused';
  if (score < 0.4) {
    label = 'Engaged';
    response = 'Continue the lesson without interruption.';
    category = 'engaged';
  } else if (score < 0.6) {
    label = 'Slightly confused';
    response = 'Offer a brief hint while the learner continues.';
    category = 'uncertain';
  }

  state.textContent = label;
  state.dataset.state = category;
  support.textContent = response;
  confusionSlider.setAttribute('aria-valuetext', `${score.toFixed(2)}, ${label}`);
  drawSignal(score);
}

if (confusionSlider) {
  confusionSlider.addEventListener('input', updateTutoringIllustration);
  updateTutoringIllustration();
  if (signalCanvas) {
    new ResizeObserver(() => drawSignal(Number(confusionSlider.value) / 100)).observe(signalCanvas);
  }
}

const photoDialog = document.getElementById('photo-dialog');
const albumData = document.getElementById('life-albums');

if (photoDialog && albumData) {
  const albums = JSON.parse(albumData.textContent);
  const dialogImage = document.getElementById('dialog-photo');
  const dialogTitle = document.getElementById('dialog-photo-title');
  const dialogCaption = document.getElementById('dialog-photo-caption');
  const dialogPosition = document.getElementById('photo-position');
  const previousButton = document.getElementById('previous-photo');
  const nextButton = document.getElementById('next-photo');
  let currentAlbum;
  let currentPhoto = 0;
  let originatingButton;

  function showPhoto(index) {
    const photos = currentAlbum.photos;
    currentPhoto = (index + photos.length) % photos.length;
    const photo = photos[currentPhoto];
    dialogImage.src = `assets/life/${photo.file}`;
    dialogImage.alt = photo.alt;
    dialogCaption.textContent = photo.caption;
    dialogPosition.textContent = `${currentPhoto + 1} / ${photos.length}`;
    previousButton.hidden = photos.length === 1;
    nextButton.hidden = photos.length === 1;
  }

  document.querySelectorAll('[data-album]').forEach(button => {
    button.addEventListener('click', () => {
      originatingButton = button;
      currentAlbum = albums[button.dataset.album];
      dialogTitle.textContent = currentAlbum.title;
      showPhoto(0);
      photoDialog.showModal();
      document.body.classList.add('photo-viewing');
    });
  });

  document.getElementById('close-photo').addEventListener('click', () => photoDialog.close());
  previousButton.addEventListener('click', () => showPhoto(currentPhoto - 1));
  nextButton.addEventListener('click', () => showPhoto(currentPhoto + 1));
  photoDialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showPhoto(currentPhoto - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(currentPhoto + 1);
    }
  });
  photoDialog.addEventListener('close', () => {
    document.body.classList.remove('photo-viewing');
    originatingButton?.focus();
  });
  photoDialog.addEventListener('click', event => {
    if (event.target !== photoDialog) return;
    const bounds = photoDialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) photoDialog.close();
  });
}

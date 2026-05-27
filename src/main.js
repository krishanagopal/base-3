// Nimbus 75 - Scroll-Animated Interactive Mechanics

// -------------------------------------------------------------
// 1. Asset Configuration & Preloader Setup
// -------------------------------------------------------------
const TOTAL_FRAMES = 185;
const images = [];
let loadedCount = 0;

const preloader = document.getElementById('preloader');
const loaderBar = document.getElementById('loader-bar');
const loaderText = document.getElementById('loader-text');

// Precalculate all padded file names e.g. "0001.jpg"
function getImageUrl(frameIndex) {
  // Pad the index to 4 digits: e.g. 1 -> "0001"
  const paddedIndex = String(frameIndex).padStart(4, '0');
  return `/assets/extracted final-keyboard-video/${paddedIndex}.jpg`;
}

// Preload all 185 images in parallel
function preloadImages(callback) {
  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    const img = new Image();
    img.src = getImageUrl(i);
    img.onload = () => {
      loadedCount++;
      const percent = Math.round((loadedCount / TOTAL_FRAMES) * 100);
      loaderBar.style.width = `${percent}%`;
      loaderText.innerText = `Preloading assets... ${percent}%`;

      if (loadedCount === TOTAL_FRAMES) {
        onPreloadComplete(callback);
      }
    };
    img.onerror = () => {
      // Fallback in case of individual frame errors to avoid locking the loader
      loadedCount++;
      if (loadedCount === TOTAL_FRAMES) {
        onPreloadComplete(callback);
      }
    };
    images.push(img);
  }
}

function onPreloadComplete(callback) {
  setTimeout(() => {
    preloader.style.opacity = '0';
    preloader.style.visibility = 'hidden';
    document.body.style.overflow = 'auto'; // Re-enable scroll
    callback();
  }, 600);
}

// Disable scroll while loading
document.body.style.overflow = 'hidden';

// -------------------------------------------------------------
// 2. High-Performance Canvas Scroll Render Engine
// -------------------------------------------------------------
const canvas = document.getElementById('keyboard-canvas');
const ctx = canvas.getContext('2d');
const runway = document.getElementById('scroll-runway');

let currentFrameIndex = 0;
let targetFrameIndex = 0;
let targetFraction = 0;

// Draw a specific preloaded frame to the canvas (with cover scale algorithm)
function drawFrame(index) {
  const img = images[index];
  if (!img) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const canvasAspect = canvas.width / canvas.height;
  const imgAspect = img.width / img.height;

  let drawWidth, drawHeight, drawX, drawY;

  if (canvasAspect > imgAspect) {
    // Canvas is wider than image aspect ratio
    drawWidth = canvas.width;
    drawHeight = canvas.width / imgAspect;
    drawX = 0;
    drawY = (canvas.height - drawHeight) / 2;
  } else {
    // Canvas is taller than image aspect ratio
    drawWidth = canvas.height * imgAspect;
    drawHeight = canvas.height;
    drawX = (canvas.width - drawWidth) / 2;
    drawY = 0;
  }

  // Draw frame with high-quality settings
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
}

// Adjust canvas dimensions and redraw frame
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const frameToDraw = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(currentFrameIndex)));
  drawFrame(frameToDraw);
}

// Process scroll coordinates and section thresholds
const sections = [
  { id: 'content-hero', start: 0, end: 0.15 },
  { id: 'content-keycaps', start: 0.15, end: 0.40 },
  { id: 'content-switches', start: 0.40, end: 0.65 },
  { id: 'content-gaskets', start: 0.65, end: 0.85 },
  { id: 'content-internals', start: 0.85, end: 1.0 }
];

function handleScroll() {
  const scrollTop = window.scrollY || window.pageYOffset;
  const runwayTop = runway.offsetTop;
  const runwayHeight = runway.offsetHeight;
  const maxScroll = runwayHeight - window.innerHeight;

  // Calculate target fraction (from 0.0 to 1.0) along the runway
  let fraction = (scrollTop - runwayTop) / maxScroll;
  targetFraction = Math.max(0, Math.min(1, fraction));

  // Control text activations based on scrolling thresholds
  sections.forEach(sec => {
    const el = document.getElementById(sec.id);
    if (targetFraction >= sec.start && targetFraction < sec.end) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  // Soft fade out of canvas when scrolling past the runway into specifications
  if (scrollTop > runwayTop + maxScroll) {
    const overshoot = scrollTop - (runwayTop + maxScroll);
    canvas.style.opacity = Math.max(0, 1 - overshoot / 400);
  } else {
    canvas.style.opacity = '1';
  }

  // Dynamic Navigation Active States
  const navLinks = document.querySelectorAll('header nav a:not(.nav-cta)');
  if (scrollTop < window.innerHeight * 1.5) {
    updateActiveNav(navLinks, 'hero');
  } else if (scrollTop >= window.innerHeight * 1.5 && scrollTop < window.innerHeight * 3.2) {
    updateActiveNav(navLinks, 'switches');
  } else if (scrollTop >= window.innerHeight * 3.2 && scrollTop < runwayHeight) {
    updateActiveNav(navLinks, 'gaskets');
  } else {
    updateActiveNav(navLinks, 'specs');
  }
}

function updateActiveNav(links, hash) {
  links.forEach(link => {
    if (link.getAttribute('href') === `#${hash}`) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// Buttery-smooth Linear Interpolation (lerp) loop inside requestAnimationFrame
function animationLoop() {
  // Target index maps from 0 to 184
  targetFrameIndex = Math.floor(targetFraction * (TOTAL_FRAMES - 1));

  // Lerp equation: currentFrameIndex += (targetFrameIndex - currentFrameIndex) * interpolationSpeed
  currentFrameIndex += (targetFrameIndex - currentFrameIndex) * 0.08;

  // Round frame to nearest integer
  const frameToDraw = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(currentFrameIndex)));
  drawFrame(frameToDraw);

  requestAnimationFrame(animationLoop);
}

// -------------------------------------------------------------
// 3. Web Audio API Tactile Key Switch Synthesizer
// -------------------------------------------------------------
let audioCtx = null;
let currentSoundProfile = 'thock';

function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// Generate White Noise Buffer
function createNoiseSource() {
  const bufferSize = audioCtx.sampleRate * 0.15; // 0.15 seconds buffer
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = buffer;
  return noiseSource;
}

// Real-Time Acoustic Synthesizer
function playKeystrokeSound(profile) {
  initAudioContext();
  const now = audioCtx.currentTime;

  // Master Gain control
  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.35, now);
  masterGain.connect(audioCtx.destination);

  if (profile === 'thock') {
    // 1. Bottom-Out impact sweep (Triangle oscillator for a solid, deep sound)
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.045);

    const oscGain = audioCtx.createGain();
    oscGain.gain.setValueAtTime(1.2, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    // 2. Case Resonance (Bandpass filtered white noise for acoustic hollow feel)
    const noise = createNoiseSource();
    const bandpassFilter = audioCtx.createBiquadFilter();
    bandpassFilter.type = 'bandpass';
    bandpassFilter.frequency.setValueAtTime(160, now);
    bandpassFilter.Q.setValueAtTime(4.0, now);

    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.3, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    // Audio connections
    osc.connect(oscGain);
    oscGain.connect(masterGain);

    noise.connect(bandpassFilter);
    bandpassFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    // Actuate synth
    osc.start(now);
    osc.stop(now + 0.15);
    noise.start(now);
    noise.stop(now + 0.15);

  } else if (profile === 'clack') {
    // 1. Bottom-Out impact sweep (Sine wave for sharp mechanical impact)
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(550, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.02);

    const oscGain = audioCtx.createGain();
    oscGain.gain.setValueAtTime(0.8, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    // 2. High-Frequency Tactile Clack Click (Filtered highpass noise)
    const noise = createNoiseSource();
    const hpFilter = audioCtx.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.setValueAtTime(1300, now);

    const bpFilter = audioCtx.createBiquadFilter();
    bpFilter.type = 'bandpass';
    bpFilter.frequency.setValueAtTime(750, now);
    bpFilter.Q.setValueAtTime(3.0, now);

    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.6, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    // Audio connections
    osc.connect(oscGain);
    oscGain.connect(masterGain);

    noise.connect(hpFilter);
    hpFilter.connect(bpFilter);
    bpFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    // Actuate synth
    osc.start(now);
    osc.stop(now + 0.05);
    noise.start(now);
    noise.stop(now + 0.05);

  } else if (profile === 'creamy') {
    // 1. Rounded bottom-out sweep
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.055);

    const oscGain = audioCtx.createGain();
    oscGain.gain.setValueAtTime(0.9, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    // 2. Soft, heavily-dampened casing puff
    const noise = createNoiseSource();
    const lpFilter = audioCtx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.setValueAtTime(260, now);

    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.25, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    // Audio connections
    osc.connect(oscGain);
    oscGain.connect(masterGain);

    noise.connect(lpFilter);
    lpFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    // Actuate synth
    osc.start(now);
    osc.stop(now + 0.09);
    noise.start(now);
    noise.stop(now + 0.09);
  }
}

// -------------------------------------------------------------
// 4. Interactive Event Listeners & customizers
// -------------------------------------------------------------
function setupInteractiveControls() {
  const virtualSwitch = document.getElementById('virtual-switch');
  const soundButtons = document.querySelectorAll('.sound-toggle-btn');
  const colorDots = document.querySelectorAll('.color-dot');
  const preOrderBtn = document.getElementById('preorder-btn');

  // Trigger switch depress and sound
  function triggerSwitch() {
    virtualSwitch.classList.add('depressed');
    playKeystrokeSound(currentSoundProfile);
    
    setTimeout(() => {
      virtualSwitch.classList.remove('depressed');
    }, 100);
  }

  virtualSwitch.addEventListener('click', triggerSwitch);

  // Bind physical keyboard triggers: Space or N key
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return; // Prevent sound spamming on hold
    
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'n') {
      // Prevent default browser scrolling only when viewing specifications switch area
      const specsRect = document.getElementById('specs').getBoundingClientRect();
      const isSpecsInView = specsRect.top < window.innerHeight && specsRect.bottom > 0;
      
      if (isSpecsInView) {
        if (key === ' ') e.preventDefault();
        triggerSwitch();
      }
    }
  });

  // Sound Profile Toggle Controls
  soundButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      soundButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentSoundProfile = btn.getAttribute('data-sound');
      
      // Actuate sound sample instantly as feedback
      triggerSwitch();
    });
  });

  // Accent Color Customizer Controls (Sunset Orange / Cloud White / Carbon Black)
  colorDots.forEach(dot => {
    dot.addEventListener('click', () => {
      colorDots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');

      const selectedColor = dot.getAttribute('data-color');
      applyColorTheme(selectedColor);
    });
  });

  // Order Submit Confirmation toast/alert
  preOrderBtn.addEventListener('click', () => {
    // Beautiful luxury confirmation alert
    const activeColorDot = document.querySelector('.color-dot.active');
    const colorTitle = activeColorDot ? activeColorDot.getAttribute('title') : 'Sunset Orange';
    
    // Create modern luxury dynamic modal or toast
    showLuxuryNotification(`Reservation Secured! Your ${colorTitle} Nimbus 75 has been reserved.`);
  });
}

// Change entire landing page accent variables dynamically in real-time
function applyColorTheme(themeName) {
  const root = document.documentElement;

  if (themeName === 'sunset-orange') {
    root.style.setProperty('--accent', '#ff9500');
    root.style.setProperty('--accent-light', '#ffb74d');
    root.style.setProperty('--accent-dark', '#b36b00');
    root.style.setProperty('--accent-rgb', '255, 149, 0');
  } else if (themeName === 'cloud-white') {
    // Cool premium white theme with silver borders and white lights
    root.style.setProperty('--accent', '#e0e0e0');
    root.style.setProperty('--accent-light', '#ffffff');
    root.style.setProperty('--accent-dark', '#7a7a7a');
    root.style.setProperty('--accent-rgb', '224, 224, 224');
  } else if (themeName === 'carbon-black') {
    // Dark copper / gold industrial luxury theme
    root.style.setProperty('--accent', '#ffaa00');
    root.style.setProperty('--accent-light', '#ffe082');
    root.style.setProperty('--accent-dark', '#c68400');
    root.style.setProperty('--accent-rgb', '255, 170, 0');
  }
}

// Show a modern custom slide-in notification
function showLuxuryNotification(message) {
  // Remove existing notification if any
  const oldToast = document.querySelector('.luxury-toast');
  if (oldToast) oldToast.remove();

  const toast = document.createElement('div');
  toast.className = 'luxury-toast';
  
  // Custom temporary styling for the luxury toast
  Object.assign(toast.style, {
    position: 'fixed',
    bottom: '30px',
    right: '30px',
    backgroundColor: 'rgba(13, 13, 13, 0.95)',
    border: '1px solid var(--accent)',
    color: '#fff',
    padding: '1.2rem 2rem',
    borderRadius: '16px',
    fontFamily: 'var(--font-sans)',
    fontSize: '0.95rem',
    fontWeight: '500',
    boxShadow: '0 15px 40px rgba(0,0,0,0.5), 0 0 20px rgba(var(--accent-rgb), 0.2)',
    zIndex: 99999,
    transform: 'translateY(100px)',
    opacity: 0,
    transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
  });

  toast.innerHTML = `<span style="color: var(--accent); margin-right: 0.8rem;">✓</span> ${message}`;
  document.body.appendChild(toast);

  // Animate Entrance
  setTimeout(() => {
    toast.style.transform = 'translateY(0)';
    toast.style.opacity = 1;
  }, 100);

  // Animate Exit
  setTimeout(() => {
    toast.style.transform = 'translateY(20px)';
    toast.style.opacity = 0;
    setTimeout(() => {
      toast.remove();
    }, 500);
  }, 4500);
}

// -------------------------------------------------------------
// 5. App Initialization Entry Point
// -------------------------------------------------------------
function init() {
  // Preload frames in background
  preloadImages(() => {
    // Setup and trigger initial canvas resizing
    resizeCanvas();
    
    // Perform initial draw of frame 0
    drawFrame(0);

    // Setup interactive component handlers
    setupInteractiveControls();

    // Bind scroll event updates
    window.addEventListener('scroll', handleScroll);
    
    // Bind resize to handle frame aspect changes
    window.addEventListener('resize', resizeCanvas);

    // Execute handled positions on startup
    handleScroll();

    // Start buttery smooth interpolating frame animation loop
    animationLoop();
  });
}

// Start core landing page application
init();

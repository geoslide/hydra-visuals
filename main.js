const img = document.createElement('img')
img.src = 'meatboy.jpg'

let audioCtx, analyser, dataArray, source
let bass = 0

// --- NUEVO: Elemento de video para la webcam ---
const video = document.createElement('video')
video.autoplay = true
video.muted = true
video.style.display = 'none'
document.body.appendChild(video)

function setupAudio() {
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(stream => {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      analyser = audioCtx.createAnalyser()
      analyser.fftSize = 256
      dataArray = new Uint8Array(analyser.frequencyBinCount)
      source = audioCtx.createMediaStreamSource(stream)
      source.connect(analyser)
      // No conectes a audioCtx.destination para evitar feedback
    })
    .catch(err => {
      alert('No se pudo acceder al micrófono: ' + err)
    })
}

// --- VIDEO (webcam) ---
function setupVideo(callback) {
  navigator.mediaDevices.getUserMedia({ video: true })
    .then(stream => {
      video.srcObject = stream
      video.onloadedmetadata = () => {
        video.play()
        callback()
      }
    })
    .catch(err => {
      alert('No se pudo acceder a la cámara: ' + err)
    })
}

function getBass() {
  if (!analyser || !dataArray) return 0;
  analyser.getByteFrequencyData(dataArray)
  let sum = 0
  for (let i = 0; i < 10; i++) sum += dataArray[i]
  return sum / 10 / 255
}

setupVideo(() => {
  const hydra = new Hydra({ canvas: document.querySelector('canvas') })

  s0.init({ src: video }) // <-- Ahora la fuente es la cámara

  let escala = 1.0
  let invertir = true
  let colorFondo = [0.1, 0.3, 1]
  let camaraNocturna = false // ¡Importante! Iniciar en false para que no se active al inicio
  let filtroActual = 0; // 0: normal, 1: negativo, 2: sepia, 3: verde
  const hud = document.getElementById('hud')

  setupAudio()

  function setHUD(texto) {
    hud.textContent = texto
    clearTimeout(hud._timeout)
    hud._timeout = setTimeout(() => {
      hud.textContent = ''
    }, 1500)
  }

  function renderVisual() {
    bass = getBass()

    let meat = src(s0)
      .scale(() => escala + bass * 0.5)

    // Aplica el filtro según filtroActual
    switch (filtroActual) {
      case 1: // Negativo
        meat = meat.invert();
        break;
      case 2: // Sepia
        meat = meat.color(1.2, 1, 0.8).contrast(1.2).brightness(0.1);
        break;
      case 3: // Verde (visión nocturna)
        meat = meat
          .contrast(2.8 + bass * 1.2)
          .brightness(0.4)
          .color(0.2, 1, 0.2)
          .layer(
            noise(8, 0.2)
              .color(0.3, 1, 0.3)
              .brightness(-0.2)
              .contrast(2)
              // .mask(shape(4, 2, 0.01)) // <-- Elimina o comenta esta línea
          );
        break;
      default: // Normal (sin filtro extra)
        break;
    }

    let output = meat;

    if (bass > 0.7) {
      output = output.layer(
        shape(3, 0.5 + bass * 0.8, 0.01)
          .color(1, 0, 0)
          .rotate(Math.PI / 2)
          .blend(o0, 0.7)
          .luma(0.2 + bass * 0.5)
      )
    }

    output.out()
  }

  function animate() {
    renderVisual()
    requestAnimationFrame(animate)
  }

  animate()

  document.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowUp':
        escala = Math.min(escala + 0.1, 2)
        setHUD(`ESCALA: ${escala.toFixed(2)}`)
        break
      case 'ArrowDown':
        escala = Math.max(escala - 0.1, 0.1)
        setHUD(`ESCALA: ${escala.toFixed(2)}`)
        break
      case 'ArrowRight':
        filtroActual = (filtroActual + 1) % 4; // Cambia entre 0,1,2,3
        let nombreFiltro = ['NORMAL', 'NEGATIVO', 'SEPIA', 'VERDE'][filtroActual];
        setHUD('FILTRO: ' + nombreFiltro);
        break
      case 'ArrowLeft':
        invertir = !invertir
        setHUD(invertir ? 'INVERTIR ON' : 'INVERTIR OFF')
        break
      case 'n':
      case 'N':
        camaraNocturna = !camaraNocturna
        setHUD(camaraNocturna ? 'CÁMARA NOCTURNA ON' : 'CÁMARA NOCTURNA OFF')
        break
      case ' ':
        if (typeof audio !== 'undefined' && audio) {
          if (audio.paused) audio.play()
          else audio.pause()
          setHUD(audio.paused ? 'PAUSA' : 'PLAY')
        }
        break
    }
  })
})
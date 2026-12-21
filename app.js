const alphabet = ["A","B","C","Ç","D","E","Ə","F","G","Ğ","H","X","I","İ","J","K","Q","L","M","N","O","Ö","P","R","S","Ş","T","U","Ü","V","Y","Z"];

const grid = document.getElementById("alphabetGrid");
const detailLetter = document.querySelector(".detail-letter");

function renderAlphabet(filter = "") {
  grid.innerHTML = "";
  const filtered = alphabet.filter(x =>
    x.toLocaleLowerCase("az").includes(filter.toLocaleLowerCase("az"))
  );

  filtered.forEach(letter => {
    const b = document.createElement("button");
    b.className = "letter-tile" + (letter === detailLetter.textContent ? " selected" : "");
    b.innerHTML = `<strong>${letter}</strong><small>Hərf</small>`;
    b.addEventListener("click", () => selectLetter(letter));
    grid.appendChild(b);
  });

  document.getElementById("letterCount").textContent = `${filtered.length} hərf`;
}

function selectLetter(letter) {
  detailLetter.textContent = letter;
  document.getElementById("detailTitle").textContent = letter + " hərfi";
  document.getElementById("detailText").textContent =
    `${letter} hərfi üzrə məşq seçildi. Bu prototipdə avtomatik hərf tanıma modeli hələ yoxdur.`;
  renderAlphabet(document.getElementById("letterSearch").value);
}

renderAlphabet();

document.getElementById("letterSearch").addEventListener("input", e => {
  renderAlphabet(e.target.value);
});

document.getElementById("practiceLetter").addEventListener("click", () => {
  document.getElementById("camera").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("navLinks").classList.toggle("open");
});

document.querySelectorAll("#navLinks a").forEach(a => {
  a.addEventListener("click", () => {
    document.getElementById("navLinks").classList.remove("open");
  });
});

// TEST BÖLMƏSİ

const questions = [
  {
    q: "İşarə dili nə üçün istifadə olunur?",
    a: ["Ünsiyyət qurmaq üçün", "Yalnız rəqs etmək üçün", "Rəqəmləri hesablamaq üçün", "Kompüteri söndürmək üçün"],
    c: 0,
    why: "İşarə dili vizual ünsiyyət dilidir."
  },
  {
    q: "AI SignClass layihəsinin əsas məqsədi nədir?",
    a: ["Oyun yaratmaq", "İşarə dilinin öyrənilməsini dəstəkləmək", "Şəkil redaktə etmək", "Musiqi dinləmək"],
    c: 1,
    why: "Layihə işarə dilinin öyrənilməsinə dəstək verir."
  },
  {
    q: "Kamera laboratoriyası nə edə bilir?",
    a: ["Bütün cümlələri tərcümə edir", "İnsanın fikrini oxuyur", "Əli və əsas nöqtələrini aşkar edir", "Səsi dəyişir"],
    c: 2,
    why: "Hazırkı versiya əlin əsas nöqtələrini izləyir."
  }
];

let qi = 0;
let score = 0;
let answered = false;

function showQuestion() {
  const q = questions[qi];
  answered = false;

  document.getElementById("quizStep").textContent =
    `SUAL ${qi + 1} / ${questions.length}`;

  document.getElementById("progressBar").style.width =
    `${(qi + 1) / questions.length * 100}%`;

  document.getElementById("question").textContent = q.q;
  document.getElementById("quizFeedback").textContent =
    "Cavab variantlarından birini seç.";

  document.getElementById("nextQuestion").disabled = true;
  document.getElementById("nextQuestion").textContent =
    qi === questions.length - 1 ? "Nəticəni göstər" : "Növbəti sual →";

  const box = document.getElementById("answers");
  box.innerHTML = "";

  q.a.forEach((a, i) => {
    const b = document.createElement("button");
    b.className = "answer";
    b.textContent = a;
    b.addEventListener("click", () => chooseAnswer(i));
    box.appendChild(b);
  });
}

function chooseAnswer(i) {
  if (answered) return;
  answered = true;

  const q = questions[qi];
  const buttons = [...document.querySelectorAll(".answer")];

  buttons.forEach((b, n) => {
    b.disabled = true;
    if (n === q.c) b.classList.add("correct");
    if (n === i && i !== q.c) b.classList.add("wrong");
  });

  if (i === q.c) score++;

  document.getElementById("quizFeedback").textContent =
    (i === q.c ? "Düzgün cavab! " : "Bu dəfə düzgün deyil. ") + q.why;

  document.getElementById("nextQuestion").disabled = false;
}

document.getElementById("nextQuestion").addEventListener("click", () => {
  if (qi < questions.length - 1) {
    qi++;
    showQuestion();
  } else {
    document.getElementById("question").textContent =
      `Test tamamlandı: ${score} / ${questions.length}`;

    document.getElementById("answers").innerHTML =
      '<button class="answer" id="restartQuiz">Yenidən başla</button>';

    document.getElementById("restartQuiz").addEventListener("click", () => {
      qi = 0;
      score = 0;
      showQuestion();
    });

    document.getElementById("quizFeedback").textContent =
      score === 3 ? "Əla nəticə!" : "Davam et, yenidən məşq edə bilərsən.";

    document.getElementById("nextQuestion").disabled = true;
    document.getElementById("nextQuestion").textContent = "Bitdi";
  }
});

showQuestion();

// KAMERA VƏ MEDIAPIPE ƏL İZLƏMƏ SİSTEMİ

const video = document.getElementById("webcam");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("startCamera");
const stopBtn = document.getElementById("stopCamera");
const statusEl = document.getElementById("cameraStatus");
const placeholder = document.getElementById("cameraPlaceholder");
const help = document.getElementById("cameraHelp");

let stream = null;
let landmarker = null;
let running = false;
let lastVideoTime = -1;
let raf = 0;

const connections = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],
  [0,17]
];

async function setupLandmarker() {
  if (landmarker) return landmarker;

  statusEl.textContent = "AI modeli yüklənir...";

  const mp = await import(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm"
  );

  const vision = await mp.FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );

  const options = {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
    },
    runningMode: "VIDEO",
    numHands: 2
  };

  try {
    landmarker = await mp.HandLandmarker.createFromOptions(
      vision,
      {
        ...options,
        baseOptions: {
          ...options.baseOptions,
          delegate: "GPU"
        }
      }
    );
  } catch (error) {
    console.warn("GPU işləmədi, CPU yoxlanılır:", error);

    landmarker = await mp.HandLandmarker.createFromOptions(
      vision,
      {
        ...options,
        baseOptions: {
          ...options.baseOptions,
          delegate: "CPU"
        }
      }
    );
  }

  return landmarker;
}

  

function drawResults(result) {
  const w = video.videoWidth;
  const h = video.videoHeight;

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  ctx.clearRect(0, 0, w, h);

  let count = 0;

  (result.landmarks || []).forEach(hand => {
    count++;

    ctx.lineWidth = Math.max(2, w / 260);
    ctx.strokeStyle = "#5de0bd";
    ctx.fillStyle = "#fff";

    connections.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(hand[a].x * w, hand[a].y * h);
      ctx.lineTo(hand[b].x * w, hand[b].y * h);
      ctx.stroke();
    });

    hand.forEach(p => {
      ctx.beginPath();
      ctx.arc(
        p.x * w,
        p.y * h,
        Math.max(3, w / 180),
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.strokeStyle = "#6d65e8";
      ctx.stroke();
    });
  });

  statusEl.textContent = count
    ? `${count} əl aşkarlandı`
    : "Əl gözlənilir";
}

async function loop() {
  if (!running) return;

  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;

    try {
      const result = landmarker.detectForVideo(
        video,
        performance.now()
      );

      drawResults(result);
    } catch (error) {
      console.warn(error);
    }
  }

  raf = requestAnimationFrame(loop);
}

startBtn.addEventListener("click", async () => {
  startBtn.disabled = true;
  statusEl.textContent = "Yüklənir...";

  help.textContent =
    "Kamera və əl izləmə modeli hazırlanır. İnternet bağlantısı lazımdır.";

  try {
    if (!navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia) {
      throw new Error("Kamera HTTPS bağlantısı tələb edir.");
    }

    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });

    video.srcObject = stream;

    await new Promise(resolve => {
      video.onloadedmetadata = resolve;
    });

    await video.play();
    await setupLandmarker();

    running = true;
    placeholder.style.display = "none";
    stopBtn.disabled = false;

    statusEl.textContent = "Aktiv";
    help.textContent =
      "Əlini kameraya göstər. Yaşıl xətlər əl nöqtələrini göstərir.";

    loop();

  } catch (err) {
    console.error("Kamera xətası:", err);

    if (stream) {
      stream.getTracks().forEach(t => t.stop());
    }

    stream = null;
    video.srcObject = null;
    startBtn.disabled = false;
    statusEl.textContent = "Xəta";

    if (err.name === "NotAllowedError" ||
        err.name === "PermissionDeniedError") {
      help.textContent =
        "Chrome sayt icazələrindən Camera → Allow seç.";
    } else if (err.name === "NotFoundError") {
      help.textContent = "Kamera tapılmadı.";
    } else {
      help.textContent =
        "Kamera açıla bilmədi: " + err.message;
    }

    placeholder.style.display = "flex";
  }
});

stopBtn.addEventListener("click", () => {
  running = false;
  cancelAnimationFrame(raf);

  if (stream) {
    stream.getTracks().forEach(t => t.stop());
  }

  stream = null;
  video.srcObject = null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  placeholder.style.display = "flex";
  startBtn.disabled = false;
  stopBtn.disabled = true;

  statusEl.textContent = "Dayandırıldı";
  help.textContent = "Kamera söndürüldü.";
});

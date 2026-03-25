/* -------------------------------------------------------------------------------- */
// Generar grid de estudiantes //
const TOTAL_BOXES = 86; // total del grid
const completedBoxes = document.querySelectorAll('.student-box.completed').length;
const wall = document.querySelector('.students-wall');

// Genera solo los que faltan (83 - 3 = 80 celdas locked)
for (let i = completedBoxes; i < TOTAL_BOXES; i++) {
    const locked = document.createElement('div');
    locked.className = 'student-box locked';
    locked.setAttribute('aria-hidden', 'true');
    wall.appendChild(locked);
}

/* -------------------------------------------------------------------------------- */






// const dayContainer = document.getElementById("dayContainer");

// ====== INIT ======
initModal();

// ====== FUNCTIONS ======
// function initModal() {}

const modalElements = {
  name: document.getElementById("modalName"),
  role: document.getElementById("modalRole"),
  avatar: document.getElementById("modalAvatar"),
  github: document.getElementById("modalGithub"),
  linkedin: document.getElementById("modalLinkedin"),
  codepen: document.getElementById("modalCodepen"),
};

function initModal() {
  const modal = document.getElementById("studentModal");
  if (!modal) return;

  modal.addEventListener("show.bs.modal", (event) => {
    const trigger = event.relatedTarget;

    modalElements.name.textContent = trigger.dataset.name;
    modalElements.role.textContent = trigger.dataset.role;
    modalElements.avatar.src = trigger.dataset.avatar;
    modalElements.github.href = trigger.dataset.github;
    modalElements.linkedin.href = trigger.dataset.linkedin;
    modalElements.codepen.href = trigger.dataset.codepen;
  });
}

// CONEXION CON SUPABASE
const { createClient } = supabase;

const supabaseUrl = "https://dbfqexgypxbjncaiphmg.supabase.co";
const supabaseKey = "sb_publishable_q4ZzxW6LmO6OMguAsI1UNw_bA3Qk370";

const client = createClient(supabaseUrl, supabaseKey);

// Referencias del DOM
// const form = document.querySelector("form");
const challengeSelect = document.getElementById("challenge_id");
const taskSelect = document.getElementById("task_id");

// ===============================
// 1️⃣ CARGAR CHALLENGES
// ===============================
challengeSelect.addEventListener("change", async () => {
  const challengeSlug = challengeSelect.value;

  // Reset inicial
  taskSelect.innerHTML = "<option value=''>Selecciona</option>";
  taskSelect.disabled = true;
  dayContainer.classList.add("d-none");

  if (!challengeSlug) return;

  // Buscar challenge
  const { data: challengeData, error: challengeError } = await client
    .from("challenges")
    .select("id")
    .eq("slug", challengeSlug)
    .single();

  if (challengeError) {
    console.error(challengeError);
    return;
  }

  // Buscar días del challenge
  const { data: tasks, error: taskError } = await client
    .from("tasks")
    .select("id, day_number")
    .eq("challenge_id", challengeData.id)
    .order("day_number", { ascending: true });

  if (taskError) {
    console.error(taskError);
    return;
  }

  // Si no hay días, no mostrar
  if (!tasks.length) return;

  tasks.forEach((task) => {
    taskSelect.innerHTML += `
      <option value="${task.id}">
        Día ${task.day_number}
      </option>
    `;
  });

  taskSelect.disabled = false;

  // Mostrar el campo Día
  dayContainer.classList.remove("d-none");
});

// ===============================
// 2️⃣ ENVIAR FORMULARIO
// ===============================
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const task_id = taskSelect.value;
  const solution_url = document.getElementById("solution_url").value.trim();

  if (!task_id) {
    alert("Selecciona un día.");
    return;
  }

  // 🔎 Buscar estudiante por email
  let { data: student, error: studentError } = await client
    .from("students")
    .select("*")
    .eq("email", email)
    .single();

  // Si no existe, lo creamos
  if (!student) {
    const { data: newStudent, error: createError } = await client
      .from("students")
      .insert([{ name, email }])
      .select()
      .single();

    if (createError) {
      alert("Error creando estudiante.");
      console.error(createError);
      return;
    }

    student = newStudent;
  }

  // 📥 Insertar submission
  const { error: submissionError } = await client.from("submissions").insert([
    {
      student_id: student.id,
      task_id: task_id,
      solution_url: solution_url,
    },
  ]);

  if (submissionError) {
    alert("Error al enviar la tarea.");
    console.error(submissionError);
  } else {
    alert("Tarea enviada correctamente 🚀");
    form.reset();
    taskSelect.disabled = true;
    taskSelect.innerHTML =
      "<option value=''>Selecciona primero un challenge</option>";
  }
});

// CARGAR CHALLENGES AL INICIAR
async function loadChallenges() {
  const { data, error } = await client
    .from("challenges")
    .select("title, slug")
    .order("id", { ascending: true });

  if (error) {
    console.error("Error cargando challenges:", error);
    challengeSelect.innerHTML = "<option value=''>Error cargando</option>";
    return;
  }

  challengeSelect.innerHTML = "<option value=''>Seleccionar</option>";

  data.forEach((challenge) => {
    challengeSelect.innerHTML += `
      <option value="${challenge.slug}">
        ${challenge.title}
      </option>
    `;
  });
}

// Ejecutar al cargar la página
loadChallenges();

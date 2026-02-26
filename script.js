// Referencias del DOM para formulario, tabla y cambio de tema.
const form = document.getElementById("contactForm");
const contactTableBody = document.getElementById("contactTableBody");
const formTitle = document.getElementById("formTitle");
const saveBtn = document.getElementById("saveBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const contactIdInput = document.getElementById("contactId");
const themeToggle = document.getElementById("themeToggle");
const emptyStateTemplate = document.getElementById("emptyStateTemplate");
const telefonoInput = document.getElementById("telefono");
const fechaNacimientoInput = document.getElementById("fechaNacimiento");

// Lista con exactamente 10 campos por contacto.
const fields = [
  "nombre",
  "apellido",
  "telefono",
  "correo",
  "direccion",
  "ciudad",
  "pais",
  "fechaNacimiento",
  "empresa",
  "notas",
];

// Estado principal cargado desde localStorage si existe.
let contacts = JSON.parse(localStorage.getItem("agenda_contacts") || "[]");

// Expresion regular para aceptar telefono de exactamente 8 digitos.
const phoneRegex = /^[0-9]{8}$/;

// Crea un ID unico para cada contacto.
function createId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
}

// Lee el formulario y devuelve un objeto contacto.
function getFormData() {
  const data = {};
  fields.forEach((field) => {
    data[field] = document.getElementById(field).value.trim();
  });
  return data;
}

// Valida telefono y fecha de nacimiento antes de guardar.
function validateFormData(data) {
  if (!phoneRegex.test(data.telefono)) {
    telefonoInput.setCustomValidity("El telefono debe contener exactamente 8 numeros.");
    telefonoInput.reportValidity();
    return false;
  }
  telefonoInput.setCustomValidity("");

  const birthDate = new Date(`${data.fechaNacimiento}T00:00:00`);
  const minBirthDate = new Date("1900-01-01T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (Number.isNaN(birthDate.getTime()) || birthDate < minBirthDate || birthDate > today) {
    fechaNacimientoInput.setCustomValidity(
      "La fecha de nacimiento debe estar entre 1900-01-01 y hoy."
    );
    fechaNacimientoInput.reportValidity();
    return false;
  }
  fechaNacimientoInput.setCustomValidity("");

  return true;
}

// Limpia formulario y vuelve al modo registro.
function resetForm() {
  form.reset();
  contactIdInput.value = "";
  formTitle.textContent = "Registrar contacto";
  saveBtn.textContent = "Guardar contacto";
  cancelEditBtn.hidden = true;
}

// Guarda contactos en almacenamiento local.
function persist() {
  localStorage.setItem("agenda_contacts", JSON.stringify(contacts));
}

// Carga contacto en formulario para editar.
function fillForm(contact) {
  contactIdInput.value = contact.id;
  fields.forEach((field) => {
    document.getElementById(field).value = contact[field] || "";
  });
  formTitle.textContent = "Modificar contacto";
  saveBtn.textContent = "Actualizar contacto";
  cancelEditBtn.hidden = false;
}

// Dibuja filas de la tabla con acciones editar/eliminar.
function renderTable() {
  contactTableBody.innerHTML = "";

  if (contacts.length === 0) {
    contactTableBody.appendChild(emptyStateTemplate.content.cloneNode(true));
    return;
  }

  contacts.forEach((contact) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${contact.nombre} ${contact.apellido}</td>
      <td>${contact.telefono}</td>
      <td>${contact.correo}</td>
      <td>${contact.ciudad || ""}</td>
      <td>${contact.empresa || ""}</td>
      <td>
        <div class="row-actions">
          <button class="btn btn-secondary" data-action="edit" data-id="${contact.id}">Editar</button>
          <button class="btn btn-danger" data-action="delete" data-id="${contact.id}">Eliminar</button>
        </div>
      </td>
    `;
    contactTableBody.appendChild(row);
  });
}

// Guardar o actualizar contacto segun modo actual.
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const payload = getFormData();
  if (!validateFormData(payload)) return;

  const editingId = contactIdInput.value;
  if (editingId) {
    contacts = contacts.map((contact) =>
      contact.id === editingId ? { ...contact, ...payload } : contact
    );
  } else {
    contacts.unshift({ id: createId(), ...payload });
  }

  persist();
  renderTable();
  resetForm();
});

// Eventos de la tabla para editar o eliminar.
contactTableBody.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;

  const id = target.dataset.id;
  const action = target.dataset.action;
  if (!id || !action) return;

  if (action === "edit") {
    const contact = contacts.find((item) => item.id === id);
    if (contact) fillForm(contact);
    return;
  }

  if (action === "delete") {
    const confirmed = window.confirm("Seguro que deseas eliminar este contacto?");
    if (!confirmed) return;

    contacts = contacts.filter((item) => item.id !== id);
    persist();
    renderTable();

    if (contactIdInput.value === id) resetForm();
  }
});

// Permite cancelar edicion.
cancelEditBtn.addEventListener("click", () => {
  resetForm();
});

// Limpia caracteres invalidos y limita telefono a 8 digitos.
telefonoInput.addEventListener("input", () => {
  const clean = telefonoInput.value.replace(/\D/g, "").slice(0, 8);
  telefonoInput.value = clean;
  telefonoInput.setCustomValidity("");
});

// Limpia mensajes de error cuando cambia la fecha.
fechaNacimientoInput.addEventListener("input", () => {
  fechaNacimientoInput.setCustomValidity("");
});

// Aplica tema claro/oscuro y guarda preferencia.
function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  localStorage.setItem("agenda_theme", theme);
}

themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark") ? "light" : "dark";
  applyTheme(nextTheme);
});

// Inicializa tema desde localStorage o preferencia del sistema.
const storedTheme = localStorage.getItem("agenda_theme");
if (storedTheme) {
  applyTheme(storedTheme);
} else {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

// Evita fechas futuras en el selector.
fechaNacimientoInput.max = new Date().toISOString().split("T")[0];

// Primera carga de la tabla.
renderTable();

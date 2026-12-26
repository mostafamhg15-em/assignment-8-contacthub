

// Save and load contacts using the browser's Local Storage.
const STORAGE_KEY = 'contacthub_contacts_v1';

function readContacts(defaultContacts = []) {
  try {
    const savedContacts = localStorage.getItem(STORAGE_KEY);
    if (savedContacts === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultContacts));
      return [...defaultContacts];
    }
    const parsedContacts = JSON.parse(savedContacts);
    return Array.isArray(parsedContacts) ? parsedContacts : [...defaultContacts];
  } catch (error) {
    console.error('Could not load contacts:', error);
    return [...defaultContacts];
  }
}

function writeContacts(contacts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    return true;
  } catch (error) {
    console.error('Could not save contacts:', error);
    return false;
  }
}


/* ---------- DOM elements and display functions ---------- */
const $ = selector => document.querySelector(selector);

const elements = {
  row: $('#rowData'), search: $('#searchInput'), total: $('#totalContacts'),
  favoritesCount: $('#favoritesCount'), emergencyCount: $('#emergencyCount'),
  contactsCount: $('#contactsCount'), favorites: $('#favoritesList'), emergency: $('#emergencyList'),
  form: $('#contactForm'), modalElement: $('#addContactModal'), modalTitle: $('#addContactModalLabel'),
  save: $('#saveContactBtn'), update: $('#updateContactBtn'), name: $('#fullName'),
  phone: $('#phoneNumber'), email: $('#emailAddress'), address: $('#address'), group: $('#group'),
  notes: $('#notes'), favorite: $('#isFavorite'), emergencyFlag: $('#isEmergency'),
  photo: $('#photoInput'), photoPreview: $('.contact-photo-preview'), addButton: $('#addContactBtn')
};

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function getInitials(name = '') {
  return String(name).trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase() || '??';
}

function contactAvatar(contact, extraClass = '') {
  if (contact.photo) return `<div class="contact-avatar ${extraClass}"><img src="${contact.photo}" alt="${escapeHTML(contact.name)}"></div>`;
  const colors = ['bg-primary', 'bg-danger', 'bg-success', 'bg-warning'];
  const color = colors[(String(contact.name).length + String(contact.phone).length) % colors.length];
  return `<div class="contact-avatar ${color} ${extraClass}">${escapeHTML(getInitials(contact.name))}</div>`;
}

function contactCard(contact) {
  const group = contact.group || 'other';
  const phone = escapeHTML(String(contact.phone).replace(/[^+\d]/g, ''));
  return `<div class="col-md-6" data-contact-id="${escapeHTML(contact.id)}"><article class="contact-card">
    <div class="contact-header">${contactAvatar(contact, `${contact.favorite ? 'favorite' : ''} ${contact.emergency ? 'emergency' : ''}`)}<div class="contact-info"><h4>${escapeHTML(contact.name)}</h4></div></div>
    <div class="contact-details"><div class="contact-detail phone"><i class="fas fa-phone"></i><span>${escapeHTML(contact.phone)}</span></div>
    ${contact.email ? `<div class="contact-detail email"><i class="fas fa-envelope"></i><span>${escapeHTML(contact.email)}</span></div>` : ''}
    ${contact.address ? `<div class="contact-detail address"><i class="fas fa-map-marker-alt"></i><span>${escapeHTML(contact.address)}</span></div>` : ''}</div>
    <div class="contact-tags"><span class="tag ${escapeHTML(group)}">${escapeHTML(group[0].toUpperCase() + group.slice(1))}</span>${contact.emergency ? '<span class="tag emergency"><i class="fas fa-heartbeat"></i> Emergency</span>' : ''}</div>
    <div class="contact-actions"><a class="contact-action call" title="Call" href="tel:${phone}"><i class="fas fa-phone"></i></a>
    ${contact.email ? `<a class="contact-action email" title="Email" href="mailto:${escapeHTML(contact.email)}"><i class="fas fa-envelope"></i></a>` : ''}
    <button type="button" class="contact-action favorite ${contact.favorite ? 'active' : ''}" data-action="favorite" title="Favorite"><i class="${contact.favorite ? 'fas' : 'far'} fa-star"></i></button>
    <button type="button" class="contact-action emergency ${contact.emergency ? 'active' : ''}" data-action="emergency" title="Emergency"><i class="${contact.emergency ? 'fas' : 'far'} fa-heart"></i></button>
    <button type="button" class="contact-action" data-action="edit" title="Edit"><i class="fas fa-edit"></i></button>
    <button type="button" class="contact-action delete" data-action="delete" title="Delete"><i class="fas fa-trash"></i></button></div></article></div>`;
}

function sidebarCard(contact, type) {
  const phone = escapeHTML(String(contact.phone).replace(/[^+\d]/g, ''));
  return `<div class="sidebar-contact-card"><div class="sidebar-contact-avatar">${contact.photo ? `<img src="${contact.photo}" alt="${escapeHTML(contact.name)}">` : escapeHTML(getInitials(contact.name))}</div>
    <div class="sidebar-contact-info"><h5>${escapeHTML(contact.name)}</h5><p>${escapeHTML(contact.phone)}</p></div><a class="sidebar-call-btn ${type}-call" href="tel:${phone}" aria-label="Call ${escapeHTML(contact.name)}"><i class="fas fa-phone"></i></a></div>`;
}

function renderContacts(allContacts, visibleContacts) {
  elements.row.innerHTML = visibleContacts.length ? visibleContacts.map(contactCard).join('') : '<div class="col-12"><p class="alert alert-light text-center border">No contacts found.</p></div>';
  const favorites = allContacts.filter(contact => contact.favorite);
  const emergency = allContacts.filter(contact => contact.emergency);
  elements.favorites.innerHTML = favorites.length ? favorites.map(contact => sidebarCard(contact, 'favorites')).join('') : '<p class="empty-sidebar">No favorite contacts yet.</p>';
  elements.emergency.innerHTML = emergency.length ? emergency.map(contact => sidebarCard(contact, 'emergency')).join('') : '<p class="empty-sidebar">No emergency contacts yet.</p>';
  elements.total.textContent = allContacts.length;
  elements.favoritesCount.textContent = favorites.length;
  elements.emergencyCount.textContent = emergency.length;
  elements.contactsCount.textContent = allContacts.length;
}

function showMessage(title, message, icon = 'success') {
  if (window.Swal) return window.Swal.fire({ title, text: message, icon, confirmButtonColor: '#6366f1' });
  window.alert(`${title}\n${message}`);
}

function showModal() {
  if (!window.bootstrap?.Modal) {
    showMessage('Bootstrap error', 'Bootstrap JavaScript did not load. Check js/bootstrap.bundle.min.js.', 'error');
    return;
  }
  window.bootstrap.Modal.getOrCreateInstance(elements.modalElement).show();
}

function hideModal() {
  if (window.bootstrap?.Modal) window.bootstrap.Modal.getOrCreateInstance(elements.modalElement).hide();
}

/* ---------- Contact data functions ---------- */
function createContact(data) {
  return { id: makeId(), ...data };
}

function updateContact(contacts, id, data) {
  return contacts.map(contact => contact.id === id ? { ...contact, ...data } : contact);
}

function removeContact(contacts, id) {
  return contacts.filter(contact => contact.id !== id);
}

function findContact(contacts, id) {
  return contacts.find(contact => contact.id === id);
}

function filterContacts(contacts, query) {
  const value = query.trim().toLowerCase();
  if (!value) return contacts;
  return contacts.filter(contact => [contact.name, contact.phone, contact.email]
    .some(item => String(item || '').toLowerCase().includes(value)));
}

function makeId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return `contact-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/* ---------- Application events and actions ---------- */
const starterContacts = [
  { id: 'sample-alyssa', name: 'Alyssa Larsen', phone: '01050079305', email: 'hevufohejy@mailinator.com', address: 'Possimus veniam co', group: 'other', notes: '', favorite: false, emergency: false, photo: '' },
  { id: 'sample-uta', name: 'Uta Salas', phone: '01050079307', email: 'damuluvuca@mailinator.com', address: 'Architecto omnis qui', group: 'family', notes: '', favorite: true, emergency: true, photo: '' }
];

let contacts = readContacts(starterContacts);
let editingContactId = null;
let selectedPhoto = '';

function refreshContacts() {
  const visibleContacts = filterContacts(contacts, elements.search.value);
  renderContacts(contacts, visibleContacts);
}

function saveToStorage() {
  if (!writeContacts(contacts)) showMessage('Storage issue', 'Could not save data. The selected photo may be too large.', 'warning');
}

function clearContactForm() {
  elements.form.reset();
  selectedPhoto = '';
  elements.photoPreview.innerHTML = '<i class="fas fa-user"></i>';
  elements.save.classList.remove('d-none');
  elements.update.classList.add('d-none');
  elements.modalTitle.textContent = 'Add New Contact';
  editingContactId = null;
}

function openAddContactForm() {
  clearContactForm();
  showModal();
}

function openEditContactForm(contactId) {
  const contact = findContact(contacts, contactId);
  if (!contact) return;
  clearContactForm();
  editingContactId = contact.id;
  elements.name.value = contact.name;
  elements.phone.value = contact.phone;
  elements.email.value = contact.email || '';
  elements.address.value = contact.address || '';
  elements.group.value = contact.group || '';
  elements.notes.value = contact.notes || '';
  elements.favorite.checked = Boolean(contact.favorite);
  elements.emergencyFlag.checked = Boolean(contact.emergency);
  selectedPhoto = contact.photo || '';
  if (selectedPhoto) elements.photoPreview.innerHTML = `<img src="${selectedPhoto}" alt="Contact photo">`;
  elements.modalTitle.textContent = 'Update Contact';
  elements.save.classList.add('d-none');
  elements.update.classList.remove('d-none');
  showModal();
}

function collectContactForm() {
  const name = elements.name.value.trim();
  const phone = elements.phone.value.trim();
  const email = elements.email.value.trim();
  if (!name || !phone) {
    showMessage('Missing information', 'Please enter the contact name and phone number.', 'warning');
    return null;
  }
  if (!/^[+\d][\d\s().-]{5,19}$/.test(phone)) {
    showMessage('Invalid phone number', 'Please enter a valid phone number.', 'warning');
    elements.phone.focus();
    return null;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showMessage('Invalid email', 'Please enter a valid email address.', 'warning');
    elements.email.focus();
    return null;
  }
  return {
    name, phone, email, address: elements.address.value.trim(), group: elements.group.value || 'other',
    notes: elements.notes.value.trim(), favorite: elements.favorite.checked,
    emergency: elements.emergencyFlag.checked, photo: selectedPhoto
  };
}

function addContact() {
  const data = collectContactForm();
  if (!data) return;
  contacts = [createContact(data), ...contacts];
  saveToStorage();
  refreshContacts();
  hideModal();
  clearContactForm();
  showMessage('Contact added!', 'The new contact has been saved.');
}

function updateCurrentContact() {
  if (!editingContactId) return;
  const data = collectContactForm();
  if (!data) return;
  contacts = updateContact(contacts, editingContactId, data);
  saveToStorage();
  refreshContacts();
  hideModal();
  clearContactForm();
  showMessage('Contact updated!', 'Your changes have been saved.');
}

async function deleteContact(contactId) {
  const contact = findContact(contacts, contactId);
  if (!contact) return;
  let confirmed;
  if (window.Swal) {
    const result = await window.Swal.fire({ title: 'Delete contact?', text: `Are you sure you want to delete ${contact.name}?`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Yes, delete', cancelButtonText: 'Cancel', confirmButtonColor: '#ef4444' });
    confirmed = result.isConfirmed;
  } else confirmed = window.confirm(`Delete ${contact.name}?`);
  if (!confirmed) return;
  contacts = removeContact(contacts, contactId);
  saveToStorage();
  refreshContacts();
  showMessage('Deleted', 'The contact was removed.');
}

function toggleContactFlag(contactId, flag) {
  const contact = findContact(contacts, contactId);
  if (!contact) return;
  contacts = updateContact(contacts, contactId, { [flag]: !contact[flag] });
  saveToStorage();
  refreshContacts();
}

function handleContactListClick(event) {
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const contactCard = actionButton.closest('[data-contact-id]');
  if (!contactCard) return;
  const contactId = contactCard.dataset.contactId;
  const action = actionButton.dataset.action;
  if (action === 'edit') openEditContactForm(contactId);
  if (action === 'delete') deleteContact(contactId);
  if (action === 'favorite' || action === 'emergency') toggleContactFlag(contactId, action);
}

function previewSelectedPhoto() {
  const file = elements.photo.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showMessage('Unsupported file', 'Choose an image file.', 'warning');
    elements.photo.value = '';
    return;
  }
  if (file.size > 1024 * 1024) {
    showMessage('Image too large', 'Choose an image smaller than 1 MB.', 'warning');
    elements.photo.value = '';
    return;
  }
  const reader = new FileReader();
  reader.addEventListener('load', () => {
    selectedPhoto = String(reader.result);
    elements.photoPreview.innerHTML = `<img src="${selectedPhoto}" alt="Contact photo preview">`;
  });
  reader.readAsDataURL(file);
}

function bindEvents() {
  elements.addButton.addEventListener('click', openAddContactForm);
  elements.save.addEventListener('click', addContact);
  elements.update.addEventListener('click', updateCurrentContact);
  elements.search.addEventListener('input', refreshContacts);
  elements.row.addEventListener('click', handleContactListClick);
  elements.photo.addEventListener('change', previewSelectedPhoto);
  elements.modalElement.addEventListener('hidden.bs.modal', clearContactForm);
  elements.form.addEventListener('submit', event => event.preventDefault());
}

bindEvents();
refreshContacts();
